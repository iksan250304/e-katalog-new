<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Headers: *");
header("Content-Type: application/json");

include 'koneksi.php';

$user = isset($_POST['username']) ? trim($_POST['username']) : '';
$jawaban = isset($_POST['jawaban_keamanan']) ? trim($_POST['jawaban_keamanan']) : '';
$new_pass = isset($_POST['password_baru']) ? trim($_POST['password_baru']) : '';

if (empty($user) || empty($jawaban) || empty($new_pass)) {
    echo json_encode(["status" => "error", "message" => "Semua kolom wajib diisi!"]);
    exit;
}

// 1. Cek apakah username dan jawaban keamanan cocok (Case Sensitive)
$sql_cek = "SELECT id FROM tb_admin WHERE username = '$user' AND jawaban_keamanan = '$jawaban'";
$query_cek = mysqli_query($conn, $sql_cek);

if (mysqli_num_rows($query_cek) > 0) {
    // 2. Jika cocok, update ke password baru (Jangan lupa MD5)
    $hashed_pass = md5($new_pass);
    $sql_update = "UPDATE tb_admin SET password = '$hashed_pass' WHERE username = '$user'";
    
    if (mysqli_query($conn, $sql_update)) {
        echo json_encode(["status" => "success", "message" => "Password berhasil diubah!"]);
    } else {
        echo json_encode(["status" => "error", "message" => "Gagal update database"]);
    }
} else {
    echo json_encode(["status" => "error", "message" => "Username atau Jawaban Keamanan salah!"]);
}
?>