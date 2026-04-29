<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Headers: *");
header("Content-Type: application/json; charset=UTF-8");

include 'koneksi.php'; 

$action = $_GET['action'] ?? '';

// 1. SALES CREATE PESANAN
if ($action == 'add_order') {
    $customer_name = $_POST['customer_name'];
    $customer_phone = $_POST['customer_phone'];
    $notes = $_POST['notes'];
    $discount = $_POST['discount'];
    $subtotal = $_POST['subtotal'];
    $total = $_POST['total'];
    $items = $_POST['items']; 
    
    // Status awal otomatis 'submitted' (sedang diproses)
    $status = 'submitted';

    $sql = "INSERT INTO tb_orders (nama_pelanggan, no_wa, catatan, diskon, subtotal, total, detail_barang, status) 
            VALUES ('$customer_name', '$customer_phone', '$notes', '$discount', '$subtotal', '$total', '$items', '$status')";

    if (mysqli_query($conn, $sql)) {
        echo json_encode(["status" => "success", "message" => "Pesanan berhasil masuk antrean"]);
    } else {
        echo json_encode(["status" => "error", "message" => mysqli_error($conn)]);
    }
}

// 2. AMBIL DATA PESANAN
if ($action == 'get_orders') {
    $sql = "SELECT * FROM tb_orders ORDER BY created_at DESC";
    $result = mysqli_query($conn, $sql);
    $orders = [];

    while ($row = mysqli_fetch_assoc($result)) {
        $row['items'] = json_decode($row['detail_barang']);
        $orders[] = $row;
    }
    echo json_encode($orders);
}

// 3. ADMIN SELESAIKAN PESANAN (UPDATE STATUS)
if ($action == 'update_status') {
    $id = $_POST['id'] ?? '';
    $status = $_POST['status'] ?? '';

    if (!empty($id) && !empty($status)) {
        $sql = "UPDATE tb_orders SET status = '$status' WHERE id = '$id'";
        
        if (mysqli_query($conn, $sql)) {
            echo json_encode(["status" => "success", "message" => "Status berhasil diperbarui ke $status"]);
        } else {
            echo json_encode(["status" => "error", "message" => mysqli_error($conn)]);
        }
    } else {
        echo json_encode(["status" => "error", "message" => "ID atau Status tidak valid"]);
    }
}

// Tambahkan ini di bawah blok update_status dalam manage_orders.php

if ($action == 'delete_order') {
    $id = $_POST['id'] ?? '';

    if (!empty($id)) {
        $sql = "DELETE FROM tb_orders WHERE id = '$id'";
        
        if (mysqli_query($conn, $sql)) {
            echo json_encode(["status" => "success", "message" => "Pesanan berhasil dihapus"]);
        } else {
            echo json_encode(["status" => "error", "message" => mysqli_error($conn)]);
        }
    } else {
        echo json_encode(["status" => "error", "message" => "ID tidak ditemukan"]);
    }
}
?>