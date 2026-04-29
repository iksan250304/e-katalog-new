<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST, GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Access-Control-Allow-Headers, Authorization, X-Requested-With");
header("Content-Type: application/json; charset=UTF-8");

include 'koneksi.php';

$action = $_GET['action'] ?? '';
$id = $_POST['id'] ?? null;

switch($action) {
    // --- AMBIL SEMUA PRODUK ---
    case 'get_products':
        $sql = "SELECT * FROM tb_barang ORDER BY id DESC";
        $result = mysqli_query($conn, $sql);
        $products = [];
        while ($row = mysqli_fetch_assoc($result)) {
            $products[] = $row;
        }
        echo json_encode($products);
        break;

    // --- AMBIL DAFTAR KATEGORI UNIK (SOLUSI REFRESH HILANG) ---
    case 'get_categories':
        // Mengambil kategori yang ada di tabel barang secara unik
        $sql = "SELECT DISTINCT kategori FROM tb_barang WHERE kategori != '' AND kategori IS NOT NULL ORDER BY kategori ASC";
        $result = mysqli_query($conn, $sql);
        $categories = [];
        while ($row = mysqli_fetch_assoc($result)) {
            $categories[] = $row['kategori'];
        }
        echo json_encode($categories);
        break;

    // --- CRUD PRODUK ---
    case 'add_product':
        $nama = $_POST['nama_barang'] ?? '';
        $kat  = $_POST['kategori'] ?? '';
        $hrg  = $_POST['harga'] ?? 0;
        $stok = $_POST['stok'] ?? 0;
        $desc = $_POST['deskripsi'] ?? '';
        $brnd = $_POST['brand'] ?? '';

        $sql = "INSERT INTO tb_barang (nama_barang, kategori, harga, stok, deskripsi, brand) 
                VALUES ('$nama', '$kat', '$hrg', '$stok', '$desc', '$brnd')";
        
        if (mysqli_query($conn, $sql)) {
            echo json_encode(["status" => "success", "id" => mysqli_insert_id($conn)]);
        } else {
            echo json_encode(["status" => "error", "message" => mysqli_error($conn)]);
        }
        break;

    case 'delete_product':
        if ($id) {
            $sql = "DELETE FROM tb_barang WHERE id = '$id'";
            if (mysqli_query($conn, $sql)) {
                echo json_encode(["status" => "success"]);
            } else {
                echo json_encode(["status" => "error", "message" => mysqli_error($conn)]);
            }
        }
        break;

    case 'update_product':
        $nama = $_POST['nama_barang'] ?? '';
        $kat  = $_POST['kategori'] ?? '';
        $hrg  = $_POST['harga'] ?? 0;
        $stok = $_POST['stok'] ?? 0;
        $desc = $_POST['deskripsi'] ?? '';
        $brnd = $_POST['brand'] ?? '';

        $sql = "UPDATE tb_barang SET 
                nama_barang='$nama', kategori='$kat', harga='$hrg', 
                stok='$stok', deskripsi='$desc', brand='$brnd' 
                WHERE id='$id'";
        
        if (mysqli_query($conn, $sql)) {
            echo json_encode(["status" => "success"]);
        } else {
            echo json_encode(["status" => "error", "message" => mysqli_error($conn)]);
        }
        break;

    // --- CRUD KATEGORI ---
    case 'update_category':
        $old = $_POST['kategori_lama'] ?? '';
        $new = $_POST['kategori_baru'] ?? '';
        
        if ($old != '' && $new != '') {
            $sql = "UPDATE tb_barang SET kategori = '$new' WHERE kategori = '$old'";
            if (mysqli_query($conn, $sql)) {
                echo json_encode(["status" => "success"]);
            } else {
                echo json_encode(["status" => "error", "message" => mysqli_error($conn)]);
            }
        } else {
            echo json_encode(["status" => "error", "message" => "Data kategori tidak lengkap"]);
        }
        break;

    case 'delete_category':
        $old = $_POST['kategori_lama'] ?? '';
        $sql = "UPDATE tb_barang SET kategori='Tanpa Kategori' WHERE kategori='$old'";
        if (mysqli_query($conn, $sql)) {
            echo json_encode(["status" => "success"]);
        } else {
            echo json_encode(["status" => "error", "message" => mysqli_error($conn)]);
        }
        break;

    default:
        echo json_encode(["status" => "error", "message" => "Aksi tidak dikenal"]);
        break;
}

mysqli_close($conn);
?>