<?php
// Izinkan akses dari aplikasi React (CORS)
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Headers: *");
header("Content-Type: application/json");

// Menghubungkan ke database MySQL
include 'koneksi.php';

// Mengambil data input dari form login
$user = isset($_POST['username']) ? trim($_POST['username']) : '';
$pass = isset($_POST['password']) ? trim($_POST['password']) : '';

// Validasi input kosong
if (empty($user) || empty($pass)) {
    echo json_encode([
        "status" => "error", 
        "message" => "Username dan password tidak boleh kosong"
    ]);
    exit;
}

// Enkripsi password menggunakan MD5 (sesuai dengan format di database Anda)
$pass_md5 = md5($pass);

/**
 * Query SQL untuk mencari user.
 * Penting: Kolom 'role' harus diambil agar React bisa membedakan Admin dan Sales.
 */
$sql = "SELECT username, role FROM tb_admin WHERE username = '$user' AND password = '$pass_md5'";
$query = mysqli_query($conn, $sql);

if ($query && mysqli_num_rows($query) > 0) {
    $data = mysqli_fetch_assoc($query);
    
    // Kirim respon sukses beserta data username dan role ke React
    echo json_encode([
        "status" => "success",
        "username" => $data['username'],
        "role" => $data['role'] // Akan mengirim 'admin' atau 'sales'
    ]);
} else {
    // Respon jika kredensial salah
    echo json_encode([
        "status" => "error",
        "message" => "Username atau password salah!"
    ]);
}
?>