<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=UTF-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: no-referrer');

function respond(int $status, array $payload): void
{
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    header('Allow: POST');
    respond(405, ['ok' => false, 'message' => 'Please submit the contact form using POST.']);
}

if ((int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > 20000) {
    respond(413, ['ok' => false, 'message' => 'The enquiry is too large to process.']);
}

$value = static function (string $key): string {
    return isset($_POST[$key]) && is_string($_POST[$key]) ? trim($_POST[$key]) : '';
};

// A successful generic response avoids revealing whether the honeypot discarded a bot submission.
if ($value('website') !== '') {
    respond(200, ['ok' => true]);
}

$name = $value('name');
$company = $value('company');
$email = $value('email');
$message = $value('message');
$product = $value('product');
$consent = $value('consent');
$length = static function (string $text): int {
    return function_exists('mb_strlen') ? mb_strlen($text, 'UTF-8') : strlen($text);
};

$errors = [];
if ($length($name) < 2 || $length($name) > 120) {
    $errors['name'] = 'Enter a name between 2 and 120 characters.';
}
if ($length($company) < 2 || $length($company) > 160) {
    $errors['company'] = 'Enter a company or organization between 2 and 160 characters.';
}
if (!filter_var($email, FILTER_VALIDATE_EMAIL) || $length($email) > 254) {
    $errors['email'] = 'Enter a valid email address.';
}
if ($length($message) < 10 || $length($message) > 6000) {
    $errors['message'] = 'Enter a message between 10 and 6000 characters.';
}
if (!in_array($consent, ['1', 'on'], true)) {
    $errors['consent'] = 'Consent is required so we can respond to your enquiry.';
}

// No submitted value is ever allowed to create additional mail headers.
foreach ([$name, $company, $email, $product] as $headerValue) {
    if (preg_match('/[\r\n\0]/', $headerValue)) {
        respond(400, ['ok' => false, 'message' => 'The submitted content is invalid.']);
    }
}
if ($length($product) > 160) {
    $product = function_exists('mb_substr') ? mb_substr($product, 0, 160, 'UTF-8') : substr($product, 0, 160);
}
if ($errors) {
    respond(422, ['ok' => false, 'errors' => $errors]);
}

$recipient = 'info@roccafert.com'; // Change this single line to route enquiries elsewhere.
$subjectCompany = function_exists('mb_substr') ? mb_substr($company, 0, 80, 'UTF-8') : substr($company, 0, 80);
$subject = 'ROCCA website enquiry - ' . $subjectCompany;
if (function_exists('mb_encode_mimeheader')) {
    $subject = mb_encode_mimeheader($subject, 'UTF-8', 'B', "\r\n");
}

$lines = [
    'New enquiry from roccafert.com',
    '',
    'Name: ' . $name,
    'Company: ' . $company,
    'Email: ' . $email,
];
if ($product !== '') {
    $lines[] = 'Product: ' . $product;
}
$lines[] = '';
$lines[] = 'Message:';
$lines[] = $message;
$lines[] = '';
$lines[] = 'The sender confirmed consent to be contacted about this enquiry.';
$body = implode("\r\n", $lines);

$headers = [
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: 8bit',
    'From: ROCCA Website <no-reply@roccafert.com>',
    'Reply-To: ' . $email,
];

if (!function_exists('mail')) {
    respond(503, ['ok' => false, 'message' => 'The hosting mail service is unavailable. Please email info@roccafert.com directly.']);
}

// Suppress PHP warnings so the browser always receives JSON; failure is still reported explicitly.
$sent = @mail($recipient, $subject, $body, implode("\r\n", $headers));
if (!$sent) {
    respond(503, ['ok' => false, 'message' => 'The message could not be sent. Please email info@roccafert.com directly.']);
}

respond(200, ['ok' => true, 'message' => 'Your enquiry has been sent.']);
