<?php
/**
 * Anfrageformular von Zirbelwerk.
 * Prüft die Eingaben, bremst Wiederholungen und schickt die Anfrage per mail() an das Postfach aus config.php.
 * Antwortet mit JSON (fetch) oder leitet ohne JavaScript auf /anfrage-danke weiter.
 */
declare(strict_types=1);

date_default_timezone_set('Europe/Berlin');

$conf = require __DIR__ . '/config.php';
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');
header('Referrer-Policy: same-origin');

$json = str_contains($_SERVER['HTTP_ACCEPT'] ?? '', 'application/json');

function antwort(bool $ok, string $text, int $code, array $fehler = []): never
{
    global $json, $conf;
    http_response_code($code);
    if ($json) {
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode(['ok' => $ok, 'nachricht' => $text, 'fehler' => $fehler], JSON_UNESCAPED_UNICODE);
        exit;
    }
    if ($ok) {
        header('Location: /anfrage-danke', true, 303);
        exit;
    }
    $h = fn (string $s): string => htmlspecialchars($s, ENT_QUOTES, 'UTF-8');
    $liste = $fehler ? '<ul>' . implode('', array_map(fn ($f) => '<li>' . $h($f) . '</li>', $fehler)) . '</ul>' : '';
    header('Content-Type: text/html; charset=utf-8');
    echo '<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
        . '<meta name="robots" content="noindex"><title>Anfrage nicht gesendet</title></head>'
        . '<body style="font-family:system-ui,sans-serif;max-width:40rem;margin:4rem auto;padding:0 1rem;line-height:1.6;color:#1B1D1F;background:#F4F1EB">'
        . '<h1>Das hat leider nicht geklappt.</h1><p>' . $h($text) . '</p>' . $liste
        . '<p><a href="javascript:history.back()">Zurück zum Formular</a>. Ihre Eingaben sind dort meist noch vorhanden. '
        . 'Oder schreiben Sie direkt an <a href="mailto:' . $h($conf['empfaenger']) . '">' . $h($conf['empfaenger']) . '</a>.</p></body></html>';
    exit;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    header('Allow: POST');
    antwort(false, 'Dieses Formular nimmt nur Anfragen über die Website an.', 405);
}

// Nur von der eigenen Website
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origin !== '') {
    $host = strtolower((string) parse_url($origin, PHP_URL_HOST));
    if ($host !== $conf['domain'] && $host !== 'www.' . $conf['domain']) {
        antwort(false, 'Die Anfrage kam nicht von dieser Website.', 403);
    }
}

/** Einzeiliger Text: ohne Steuerzeichen und Zeilenumbrüche, gekürzt */
function zeile(string $k, int $max = 200): string
{
    $v = (string) ($_POST[$k] ?? '');
    $v = preg_replace('/[\x00-\x1F\x7F]+/u', ' ', $v) ?? '';
    return trim(mb_substr($v, 0, $max));
}
/** Mehrzeiliger Text: Zeilenumbrüche bleiben, andere Steuerzeichen nicht */
function text(string $k, int $max = 4000): string
{
    $v = str_replace(["\r\n", "\r"], "\n", (string) ($_POST[$k] ?? ''));
    $v = preg_replace('/[\x00-\x08\x0B-\x1F\x7F]+/u', '', $v) ?? '';
    return trim(mb_substr($v, 0, $max));
}

// Honigtopf: Menschen sehen dieses Feld nicht
if (zeile('website') !== '') {
    antwort(true, 'Danke.', 200);
}

// Zu schnell oder uralt
$t = (int) ($_POST['t'] ?? 0);
if ($t > 0) {
    $alter = time() - intdiv($t, 1000);
    if ($alter < (int) $conf['min_sekunden']) {
        antwort(false, 'Das ging etwas zu schnell. Bitte senden Sie das Formular noch einmal.', 400);
    }
    if ($alter > 86400 * 2) {
        antwort(false, 'Die Seite war sehr lange geöffnet. Bitte laden Sie sie neu und senden Sie noch einmal.', 400);
    }
}

// Pflichtfelder und Formate
$fehler = [];
$kategorie = zeile('kategorie', 40);
if (!array_key_exists($kategorie, $conf['kategorien'])) {
    $fehler[] = 'Bitte wählen Sie aus, worum es geht.';
}
$beschreibung = text('beschreibung');
if (mb_strlen($beschreibung) < 20) {
    $fehler[] = 'Bitte beschreiben Sie Ihr Teil in ein paar Sätzen (mindestens 20 Zeichen).';
}
$name = zeile('name', 120);
if (mb_strlen($name) < 2) {
    $fehler[] = 'Bitte geben Sie Ihren Namen an.';
}
$email = zeile('email', 200);
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    $fehler[] = 'Bitte prüfen Sie Ihre E-Mail-Adresse.';
}
$telefon = zeile('telefon', 40);
if ($telefon !== '' && !preg_match('/^[0-9 +()\/.-]{5,40}$/', $telefon)) {
    $fehler[] = 'Die Telefonnummer enthält ungültige Zeichen.';
}
$original = zeile('original', 40);
if ($original !== '' && !array_key_exists($original, $conf['original'])) {
    $original = '';
}
$einsatz = array_values(array_filter(
    array_map('strval', (array) ($_POST['einsatz'] ?? [])),
    fn ($e) => array_key_exists($e, $conf['einsatz'])
));
$stueck = max(1, min(100000, (int) ($_POST['stueckzahl'] ?? 1)));
$geraet = zeile('geraet');
$masse = zeile('masse');
$termin = zeile('termin');
$ort = zeile('ort', 120);
$rueckweg = zeile('rueckweg', 20) === 'telefon' ? 'Telefon' : 'E-Mail';

// Ohne Zeitstempel (kein JavaScript): Linksammlungen sind fast immer Spam
if ($t === 0 && preg_match_all('~https?://~i', $beschreibung) > 2) {
    $fehler[] = 'Bitte schicken Sie höchstens zwei Links mit.';
}
if ($fehler) {
    antwort(false, 'Bitte prüfen Sie Ihre Angaben.', 422, $fehler);
}

// Wiederholungen bremsen: Zähler je gehashter IP, nur Zeitstempel der letzten Stunde
$ordner = __DIR__ . '/.data';
if (!is_dir($ordner)) {
    @mkdir($ordner, 0700, true);
}
$ip = $_SERVER['REMOTE_ADDR'] ?? '0';
$datei = $ordner . '/' . hash('sha256', $conf['salz'] . $ip) . '.json';
$jetzt = time();
$liste = [];
$fp = @fopen($datei, 'c+');
if ($fp && flock($fp, LOCK_EX)) {
    $roh = stream_get_contents($fp);
    $liste = array_values(array_filter((array) json_decode($roh ?: '[]', true), fn ($s) => is_int($s) && $s > $jetzt - 3600));
    if (count($liste) >= (int) $conf['rate_limit_stunde']) {
        flock($fp, LOCK_UN);
        fclose($fp);
        antwort(false, 'Von Ihrem Anschluss kamen in der letzten Stunde schon mehrere Anfragen. Bitte versuchen Sie es später noch einmal oder schreiben Sie direkt eine E-Mail.', 429);
    }
    $liste[] = $jetzt;
    ftruncate($fp, 0);
    rewind($fp);
    fwrite($fp, json_encode($liste));
    fflush($fp);
    flock($fp, LOCK_UN);
    fclose($fp);
}
// Zählerdateien, die älter als zwei Stunden sind, bei jeder Anfrage löschen
foreach (glob($ordner . '/*.json') ?: [] as $f) {
    if (@filemtime($f) < $jetzt - 7200) {
        @unlink($f);
    }
}

// E-Mail zusammenstellen
$label = $conf['kategorien'][$kategorie];
$einsatzText = $einsatz ? implode(', ', array_map(fn ($e) => $conf['einsatz'][$e], $einsatz)) : 'keine Angabe';
$zeilen = [
    'Neue Anfrage über ' . $conf['url'],
    '',
    'Worum es geht: ' . $label,
    'Stückzahl:     ' . $stueck,
    'Original:      ' . ($original !== '' ? $conf['original'][$original] : 'keine Angabe'),
    'Gerät/Teil:    ' . ($geraet !== '' ? $geraet : 'keine Angabe'),
    'Größe:         ' . ($masse !== '' ? $masse : 'keine Angabe'),
    'Einsatz:       ' . $einsatzText,
    'Zeitrahmen:    ' . ($termin !== '' ? $termin : 'keine Angabe'),
    '',
    'Beschreibung:',
    $beschreibung,
    '',
    'Kontakt',
    'Name:          ' . $name,
    'E-Mail:        ' . $email,
    'Telefon:       ' . ($telefon !== '' ? $telefon : 'keine Angabe'),
    'Ort:           ' . ($ort !== '' ? $ort : 'keine Angabe'),
    'Antwort per:   ' . $rueckweg,
    '',
    'Gesendet am ' . date('d.m.Y \u\m H:i') . ' Uhr',
];
$betreff = mb_encode_mimeheader('Anfrage: ' . $label . ' von ' . $name, 'UTF-8', 'Q');
$absender = filter_var($conf['absender'], FILTER_VALIDATE_EMAIL) ? $conf['absender'] : $conf['empfaenger'];
$kopf = implode("\r\n", [
    'From: ' . mb_encode_mimeheader($conf['name'] . ' Formular', 'UTF-8', 'Q') . ' <' . $absender . '>',
    'Reply-To: ' . $email,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: 8bit',
    'X-Mailer: Zirbelwerk-Formular',
]);
$ok = mail($conf['empfaenger'], $betreff, implode("\n", $zeilen), $kopf, '-f' . $absender);

if (!$ok) {
    antwort(false, 'Die Anfrage konnte gerade nicht verschickt werden. Bitte schreiben Sie mir direkt eine E-Mail.', 500);
}

// Optionale Eingangsbestätigung an die anfragende Person
if (!empty($conf['bestaetigung'])) {
    $txt = "Guten Tag " . $name . ",\n\nIhre Anfrage zu \"" . $label . "\" ist angekommen. Ich melde mich bei Ihnen.\n\n"
        . $conf['name'] . "\n" . $conf['url'] . "\n";
    $k2 = implode("\r\n", [
        'From: ' . mb_encode_mimeheader($conf['name'], 'UTF-8', 'Q') . ' <' . $absender . '>',
        'MIME-Version: 1.0',
        'Content-Type: text/plain; charset=UTF-8',
        'Content-Transfer-Encoding: 8bit',
    ]);
    @mail($email, mb_encode_mimeheader('Ihre Anfrage bei ' . $conf['name'], 'UTF-8', 'Q'), $txt, $k2, '-f' . $absender);
}

antwort(true, 'Vielen Dank. Ihre Anfrage ist angekommen.', 200);
