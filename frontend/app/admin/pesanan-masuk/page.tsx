import { redirect } from "next/navigation";

/**
 * Menu "Pesanan Masuk" digabung ke "Orderan" (keputusan tim).
 * Pesanan yang belum dicek owner = tab filter "Baru" + "Pending" di Orderan
 * (dengan titik maroon = unread). Rute lama dialihkan ke sana.
 */
export default function PesananMasukRedirect() {
  redirect("/admin/orderan");
}
