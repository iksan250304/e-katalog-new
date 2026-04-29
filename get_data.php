<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *'); // Agar bisa diakses oleh React (Vite)

include "koneksi.php";

$query = mysqli_query($conn, "SELECT * FROM tb_barang");
$data_barang = [];

while ($row = mysqli_fetch_assoc($query)) {
    $data_barang[] = $row;
}

echo json_encode($data_barang);
?>