<?php
include 'koneksi.php';

$user = $_POST['username'];
$jawaban = $_POST['jawaban_keamanan'];

$sql = "SELECT * FROM tb_admin WHERE username = '$user' AND jawaban_keamanan = '$jawaban'";
$query = mysqli_query($conn, $sql);

if (mysqli_num_rows($query) > 0) {
    echo json_encode([
        "status" => "success",
        "message" => "Verifikasi Berhasil! Silakan masukkan password baru."
    ]);
} else {
    echo json_encode([
        "status" => "error",
        "message" => "Jawaban keamanan salah!"
    ]);
}
?>