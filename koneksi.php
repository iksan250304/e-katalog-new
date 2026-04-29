<?php
// Header agar tidak diblokir browser (CORS)
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Headers: *");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");

// KONFIGURASI LOKAL (XAMPP)
$host = "localhost"; 
$user = "root";      
$pass = "";          // Default XAMPP adalah kosong
$db   = "e_kat_sansicomedica"; // Nama database di phpMyAdmin lokal Anda

$conn = mysqli_connect($host, $user, $pass, $db);

if (!$conn) {
    // Mengembalikan error dalam bentuk JSON agar React tidak bingung
    header('Content-Type: application/json');
    die(json_encode(["status" => "error", "message" => "Koneksi database lokal gagal"]));
}
?>