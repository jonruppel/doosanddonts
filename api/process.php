<?php
declare(strict_types=1);

header('Access-Control-Allow-Origin: *');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    send_json(['error' => 'Method not allowed'], 405);
}

require_once __DIR__ . '/config.php';

// Environment notes
// cURL is required only for Gemini calls; fallback will still work
if (GEMINI_API_KEY && !extension_loaded('curl')) {
    header('X-Processing-Mode: fallback-no-curl');
    // Continue; we will skip Gemini and use fallback
}

if (!isset($_FILES['image']) || $_FILES['image']['error'] !== UPLOAD_ERR_OK) {
    send_json(['error' => 'Image upload failed'], 400);
}

// Get the hairstyle prompt or mode
$userPromptRaw = isset($_POST['prompt']) ? (string)$_POST['prompt'] : '';
$userPrompt = trim($userPromptRaw);
$userPrompt = mb_substr($userPrompt, 0, 500); // safety cap
$mode = $_POST['mode'] ?? 'text'; // 'text' or 'reference'

// Handle reference image if provided
$referenceImageData = null;
if ($mode === 'reference' && isset($_FILES['reference_image']) && $_FILES['reference_image']['error'] === UPLOAD_ERR_OK) {
    $referenceImageData = file_get_contents($_FILES['reference_image']['tmp_name']);
    $refImgInfo = @getimagesize($_FILES['reference_image']['tmp_name']) ?: null;
    $refMime = is_array($refImgInfo) && isset($refImgInfo['mime']) ? (string)$refImgInfo['mime'] : '';
    if (!preg_match('/^image\/(jpeg|png)$/i', $refMime)) {
        send_json(['error' => 'Reference image must be JPEG or PNG'], 400);
    }
}

// In production, avoid emitting HTML errors which confuse the frontend
error_reporting(E_ALL);
ini_set('display_errors', '0');

$upload = $_FILES['image'];
if (!isset($upload['tmp_name']) || !is_uploaded_file($upload['tmp_name'])) {
    send_json(['error' => 'No valid image uploaded'], 400);
}

$tmpName = $upload['tmp_name'];
$imgInfo = @getimagesize($tmpName) ?: null;
$mime = is_array($imgInfo) && isset($imgInfo['mime']) ? (string)$imgInfo['mime'] : '';
if (!preg_match('/^image\/(jpeg|png)$/i', $mime)) {
    send_json(['error' => 'Only JPEG or PNG images are supported'], 400);
}

// Read image data into memory (no temp files)
$imageData = file_get_contents($tmpName);

// Require Gemini; if unavailable, return error (no custom fallback)
if (!(GEMINI_API_KEY && function_exists('curl_init'))) {
    header('X-Processing-Mode: error-no-gemini');
    send_json(['error' => 'Service temporarily unavailable. Please try again.'], 503);
}

// Use Gemini 2.5 Flash Image for hairstyle changing
$result = call_gemini_hairstyle_change($imageData, GEMINI_API_KEY, GEMINI_MODEL, $userPrompt, $referenceImageData, $mode);
if ($result && isset($result['resultB64'])) {
    header('X-Processing-Mode: gemini-hairstyle-change');
    header('Content-Type: application/json');
    echo json_encode([
        'success' => true,
        'resultImage' => $result['resultB64'],
        'mimeType' => $result['mimeType'] ?? 'image/png',
        'effectivePrompt' => $result['effectivePrompt'] ?? null
    ]);
    exit;
}

// Gemini failed → return error; UI will prompt user to retry
header('X-Processing-Mode: error-gemini');
send_json(['error' => 'Something went wrong processing the image. Please try again.'], 502);

function call_gemini_hairstyle_change(string $imageData, string $apiKey, string $model, string $userPrompt = '', ?string $referenceImageData = null, string $mode = 'text'): ?array {
    // Use Gemini 2.5 Flash Image (same as deletethem) for image editing
    $url = 'https://generativelanguage.googleapis.com/v1beta/models/' . rawurlencode($model) . ':generateContent';

    // Pass the image as-is for full-image hairstyle changing
    $imageB64 = base64_encode($imageData);

    // Get original image dimensions to include in prompt
    $imageInfo = getimagesizefromstring($imageData);
    $originalWidth = $imageInfo[0];
    $originalHeight = $imageInfo[1];
    
    // Debug log the dimensions we're working with
    error_log("Original canvas dimensions: {$originalWidth}x{$originalHeight}");

    // Calculate aspect ratio for explicit instruction
    $aspectRatio = round($originalWidth / $originalHeight, 3);
    $isLandscape = $originalWidth > $originalHeight;
    $isPortrait = $originalHeight > $originalWidth;
    $orientationText = $isLandscape ? "landscape" : ($isPortrait ? "portrait" : "square");

    // Build the prompt based on mode - following deletethem's successful pattern
    $baseInstruction = "Edit this image. The output MUST be exactly {$originalWidth}x{$originalHeight} pixels ({$orientationText} orientation, aspect ratio {$aspectRatio}:1). Do NOT change the image dimensions or aspect ratio. Keep the exact {$originalWidth}x{$originalHeight} size. Return only the edited image (inline data).";
    
    if ($mode === 'reference' && $referenceImageData) {
        $referenceB64 = base64_encode($referenceImageData);
        $prompt = "CRITICAL: Transform the person's hairstyle to match the hairstyle shown in the reference image. The new hairstyle MUST look completely natural and realistic with proper lighting, shadows, and highlights that match the original photo's lighting conditions. Ensure the hair texture, shine, and color blend seamlessly with the person's natural appearance. Keep the person's face, skin tone, clothing, and background exactly the same - only change the hairstyle while maintaining photorealistic quality. {$baseInstruction}";
        
        $parts = [
            [ 'text' => $prompt ],
            [ 'inlineData' => [ 'mimeType' => 'image/jpeg', 'data' => $imageB64 ] ],
            [ 'inlineData' => [ 'mimeType' => 'image/jpeg', 'data' => $referenceB64 ] ]
        ];
    } else {
        // Text-based hairstyle change
        if (empty($userPrompt)) {
            $userPrompt = "give them a modern, stylish hairstyle";
        }
        
        $prompt = "CRITICAL: Transform the person's hairstyle to: {$userPrompt}. The new hairstyle MUST look completely natural and realistic with proper lighting, shadows, and highlights that match the original photo's lighting conditions. Ensure the hair has realistic texture, natural shine, and appropriate color that blends seamlessly with the person's appearance. Keep the person's face, skin tone, clothing, and background exactly the same - only change the hairstyle while maintaining photorealistic quality. {$baseInstruction}";
        
        $parts = [
            [ 'text' => $prompt ],
            [ 'inlineData' => [ 'mimeType' => 'image/jpeg', 'data' => $imageB64 ] ]
        ];
    }

    $payload = [
        'contents' => [[
            'parts' => $parts
        ]],
        'generationConfig' => [
            'temperature' => 0.1,
            'candidateCount' => 1,
            'maxOutputTokens' => 8192
        ]
    ];

    $payloadJson = json_encode($payload);

    $ch = curl_init($url);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_POST, true);
    curl_setopt($ch, CURLOPT_TIMEOUT, 120);
    curl_setopt($ch, CURLOPT_HTTPHEADER, [ 'Content-Type: application/json; charset=UTF-8', 'x-goog-api-key: ' . $apiKey ]);
    curl_setopt($ch, CURLOPT_POSTFIELDS, $payloadJson);
    $resp = curl_exec($ch);

    if ($resp === false) {
        curl_close($ch);
        return null;
    }

    $status = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);
    $data = json_decode($resp, true);

    if ($status >= 200 && $status < 300 && isset($data['candidates'][0]['content']['parts'])) {
        $bestB64 = null;
        $bestLen = -1;
        $bestMime = 'image/png';
        foreach ($data['candidates'][0]['content']['parts'] as $part) {
            if (isset($part['inlineData']['data']) && isset($part['inlineData']['mimeType']) && str_starts_with($part['inlineData']['mimeType'], 'image/')) {
                $b64 = $part['inlineData']['data'];
                $len = strlen($b64);
                if ($len > $bestLen) { $bestLen = $len; $bestB64 = $b64; $bestMime = $part['inlineData']['mimeType']; }
            }
            if (isset($part['text'])) {
                $maybe = extract_image_from_text_data_url($part['text']);
                if ($maybe) {
                    $b64 = $maybe['b64'];
                    $len = strlen($b64);
                    if ($len > $bestLen) { $bestLen = $len; $bestB64 = $b64; $bestMime = $maybe['mime']; }
                }
            }
        }
        if ($bestB64) {
            return ['resultB64' => $bestB64, 'mimeType' => $bestMime, 'effectivePrompt' => $prompt];
        }
    }
    return null;
}

function extract_image_from_text_data_url(string $text): ?array {
    // Look for data URL patterns in text
    if (preg_match('/data:image\/([a-z]+);base64,([A-Za-z0-9+\/=]+)/', $text, $matches)) {
        $ext = $matches[1];
        $b64 = $matches[2];
        $mime = "image/{$ext}";
        return ['b64' => $b64, 'mime' => $mime];
    }
    return null;
}

function send_json(array $data, int $status = 200): void {
    http_response_code($status);
    header('Content-Type: application/json');
    echo json_encode($data);
    exit;
}
