package vchung.ph59842.app_datve;

import android.content.Context;
import android.content.Intent;
import android.os.Bundle;
import android.view.View;
import android.widget.ImageView;
import android.widget.ProgressBar;
import android.widget.TextView;
import android.widget.Toast;

import androidx.activity.EdgeToEdge;
import androidx.annotation.Nullable;
import androidx.appcompat.app.AppCompatActivity;
import androidx.recyclerview.widget.LinearLayoutManager;
import androidx.recyclerview.widget.RecyclerView;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import vchung.ph59842.app_datve.api.ApiClient;
import vchung.ph59842.app_datve.api.ApiService;
import vchung.ph59842.app_datve.models.ApiResponse;
import vchung.ph59842.app_datve.models.Ticket;
import com.bumptech.glide.Glide;

public class MyTicketsActivity extends AppCompatActivity {
    private RecyclerView recyclerView;
    private ProgressBar progressBar;
    private TicketsAdapter adapter;
    private String autoOpenTicketId;
    private String currentStatus = null; // null -> all | pending | confirmed

    public static Intent createIntent(Context ctx) {
        return new Intent(ctx, MyTicketsActivity.class);
    }
    public static Intent createIntent(Context ctx, String ticketId) {
        Intent i = new Intent(ctx, MyTicketsActivity.class);
        i.putExtra("autoOpenTicketId", ticketId);
        return i;
    }

    @Override
    protected void onCreate(@Nullable Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        setContentView(R.layout.activity_my_tickets);

        View back = findViewById(R.id.btnBackMyTickets);
        if (back != null) back.setOnClickListener(v -> finish());

        recyclerView = findViewById(R.id.recyclerMyTickets);
        progressBar = findViewById(R.id.progressTickets);
        recyclerView.setLayoutManager(new LinearLayoutManager(this));
        adapter = new TicketsAdapter(new ArrayList<>());
        recyclerView.setAdapter(adapter);

        // Swipe to delete for cancelled / expired tickets
        androidx.recyclerview.widget.ItemTouchHelper helper = new androidx.recyclerview.widget.ItemTouchHelper(
                new androidx.recyclerview.widget.ItemTouchHelper.SimpleCallback(0,
                        androidx.recyclerview.widget.ItemTouchHelper.LEFT | androidx.recyclerview.widget.ItemTouchHelper.RIGHT) {
                    @Override
                    public boolean onMove(RecyclerView recyclerView, RecyclerView.ViewHolder viewHolder, RecyclerView.ViewHolder target) {
                        return false;
                    }

                    @Override
                    public void onSwiped(RecyclerView.ViewHolder viewHolder, int direction) {
                        int pos = viewHolder.getAdapterPosition();
                        if (pos < 0 || pos >= adapter.getItemCount()) {
                            adapter.notifyDataSetChanged();
                            return;
                        }
                        Ticket t = adapter.getItemAt(pos);
                        String st = t != null && t.getStatus() != null ? t.getStatus().toLowerCase() : "";
                        // Chỉ cho xóa vé đã hủy hoặc hết hạn
                        if (!"cancelled".equals(st) && !"expired".equals(st)) {
                            Toast.makeText(MyTicketsActivity.this, "Chỉ có thể xóa vé đã hủy hoặc hết hạn", Toast.LENGTH_SHORT).show();
                            adapter.notifyItemChanged(pos);
                            return;
                        }

                        new android.app.AlertDialog.Builder(MyTicketsActivity.this)
                                .setTitle("Xóa vé khỏi danh sách")
                                .setMessage("Bạn có chắc muốn xóa vé này khỏi danh sách? (Không ảnh hưởng tới dữ liệu trên hệ thống)")
                                .setNegativeButton("Hủy", (d, w) -> {
                                    d.dismiss();
                                    adapter.notifyItemChanged(pos);
                                })
                                .setPositiveButton("Xóa", (d, w) -> {
                                    adapter.removeAt(pos);
                                })
                                .show();
                    }
                });
        helper.attachToRecyclerView(recyclerView);

        // Scan button: allow paste/enter ticketId or QR content
        View scan = findViewById(R.id.btnScanQrMyTickets);
        if (scan != null) scan.setOnClickListener(v -> showScanPrompt());

        // Read auto-open ticket id if provided
        autoOpenTicketId = getIntent().getStringExtra("autoOpenTicketId");

        androidx.swiperefreshlayout.widget.SwipeRefreshLayout swipe = findViewById(R.id.swipeTickets);
        if (swipe != null) {
            swipe.setOnRefreshListener(() -> {
                loadTickets(() -> swipe.setRefreshing(false));
            });
        }
        // Filter group
        android.widget.RadioGroup group = findViewById(R.id.groupFilter);
        if (group != null) {
            group.setOnCheckedChangeListener((g, checkedId) -> {
                if (checkedId == R.id.rbPending) {
                    currentStatus = "pending";
                } else if (checkedId == R.id.rbConfirmed) {
                    currentStatus = "confirmed";
                } else if (checkedId == R.id.rbCancelled) {
                    currentStatus = "cancelled";
                } else if (checkedId == R.id.rbRefunded) {
                    currentStatus = "refunded";
                } else if (checkedId == R.id.rbExpired) {
                    currentStatus = "expired";
                } else {
                    currentStatus = null; // Tất cả
                }
                loadTickets(null);
            });
        }
        loadTickets(null);
    }

    private void loadTickets(@androidx.annotation.Nullable Runnable done) {
        UserSession session = new UserSession(this);
        if (!session.isLoggedIn()) {
            Toast.makeText(this, "Chưa đăng nhập", Toast.LENGTH_SHORT).show();
            if (done != null) done.run();
            return;
        }
        progressBar.setVisibility(View.VISIBLE);
        ApiService api = ApiClient.getApiService(this);
        String status = currentStatus; // null -> all
        android.util.Log.d("MyTicketsActivity", "Calling /tickets/me with status=" + status);
        api.getMyTickets(status, 1, 50).enqueue(new retrofit2.Callback<ApiResponse<List<Ticket>>>() {
            @Override
            public void onResponse(retrofit2.Call<ApiResponse<List<Ticket>>> call, retrofit2.Response<ApiResponse<List<Ticket>>> response) {
                progressBar.setVisibility(View.GONE);
                if (response.isSuccessful() && response.body() != null && response.body().isSuccess()) {
                    List<Ticket> data = response.body().getData();
                    adapter.setItems(data != null ? data : new ArrayList<>());
                    // Cache offline
                    saveCache(data);
                    // Auto open QR for a specific ticket if requested
                    if (autoOpenTicketId != null && !autoOpenTicketId.isEmpty()) {
                        showTicketQr(autoOpenTicketId);
                        autoOpenTicketId = null; // avoid repeat
                    }
                } else {
                    Toast.makeText(MyTicketsActivity.this, "Không tải được vé", Toast.LENGTH_SHORT).show();
                    // Try load from cache
                    List<Ticket> cached = loadCache();
                    if (cached != null) adapter.setItems(cached);
                }
                if (done != null) done.run();
            }

            @Override
            public void onFailure(retrofit2.Call<ApiResponse<List<Ticket>>> call, Throwable t) {
                progressBar.setVisibility(View.GONE);
                Toast.makeText(MyTicketsActivity.this, "Lỗi mạng: " + t.getMessage(), Toast.LENGTH_SHORT).show();
                List<Ticket> cached = loadCache();
                if (cached != null) adapter.setItems(cached);
                if (done != null) done.run();
            }
        });
    }

    private String getUserIdFromPrefs() {
        UserSession session = new UserSession(this);
        return session.getUserId();
    }

    private void saveCache(List<Ticket> data) {
        try {
            String json = new com.google.gson.Gson().toJson(data);
            getSharedPreferences("app_cache", MODE_PRIVATE)
                    .edit()
                    .putString("tickets_cache", json)
                    .apply();
        } catch (Exception ignore) {}
    }

    private List<Ticket> loadCache() {
        try {
            String json = getSharedPreferences("app_cache", MODE_PRIVATE)
                    .getString("tickets_cache", null);
            if (json == null || json.isEmpty()) return null;
            java.lang.reflect.Type type = new com.google.gson.reflect.TypeToken<java.util.List<Ticket>>() {}
                    .getType();
            return new com.google.gson.Gson().fromJson(json, type);
        } catch (Exception e) { return null; }
    }

    private void showScanPrompt() {
        android.app.AlertDialog.Builder b = new android.app.AlertDialog.Builder(this);
        b.setTitle("Nhập mã vé hoặc dán QR");
        final android.widget.EditText input = new android.widget.EditText(this);
        input.setHint("ticketId hoặc payload QR");
        input.setSingleLine(false);
        input.setMinLines(2);
        input.setMaxLines(4);
        int pad = (int)(getResources().getDisplayMetrics().density * 16);
        input.setPadding(pad, pad/2, pad, pad/2);
        b.setView(input);
        b.setNegativeButton("Hủy", (d, w) -> d.dismiss());
        b.setPositiveButton("Mở", (d, w) -> {
            String text = input.getText() != null ? input.getText().toString().trim() : "";
            if (text.isEmpty()) { Toast.makeText(this, "Vui lòng nhập mã", Toast.LENGTH_SHORT).show(); return; }
            String tid = extractTicketId(text);
            if (tid == null || tid.isEmpty()) {
                Toast.makeText(this, "Không nhận diện được ticketId", Toast.LENGTH_SHORT).show();
                return;
            }
            try { startActivity(TicketCheckinActivity.createIntent(this, tid)); } catch (Exception ignore) {}
        });
        b.show();
    }

    private String extractTicketId(String input) {
        try {
            // If looks like plain ObjectId
            if (input.matches("[0-9a-fA-F]{24}")) return input;
            // If starts with TICKET-<id>
            if (input.startsWith("TICKET-")) return input.substring("TICKET-".length());
            // If QR payload format base64.signature
            if (input.contains(".")) {
                String b64 = input.split("\\.")[0];
                // URL-safe to standard base64
                String std = b64.replace('-', '+').replace('_', '/');
                int pad = (4 - (std.length() % 4)) % 4;
                std = std + "====".substring(0, pad);
                byte[] decoded = android.util.Base64.decode(std, android.util.Base64.DEFAULT);
                String json = new String(decoded, java.nio.charset.StandardCharsets.UTF_8);
                org.json.JSONObject o = new org.json.JSONObject(json);
                if (o.optString("type", "").equals("ticket")) {
                    return o.optString("ticketId", null);
                }
            }
        } catch (Exception ignore) {}
        return null;
    }
    // Adapter
    class TicketsAdapter extends RecyclerView.Adapter<TicketsAdapter.VH> {
        private List<Ticket> items;
        // simple memory cache for details to avoid refetching
        private Map<String, Map<String, Object>> detailCache = new HashMap<>();
        TicketsAdapter(List<Ticket> items) { this.items = items; }
        void setItems(List<Ticket> items) { this.items = items; notifyDataSetChanged(); }
        Ticket getItemAt(int pos) { return (items != null && pos >= 0 && pos < items.size()) ? items.get(pos) : null; }
        void removeAt(int pos) {
            if (items == null || pos < 0 || pos >= items.size()) return;
            items.remove(pos);
            notifyItemRemoved(pos);
        }
        @Override public VH onCreateViewHolder(android.view.ViewGroup parent, int viewType) {
            android.view.View v = getLayoutInflater().inflate(R.layout.item_ticket, parent, false);
            return new VH(v);
        }
        @Override public void onBindViewHolder(VH h, int pos) {
            Ticket t = items.get(pos);
            String fallbackTitle = "Vé " + (t.getTicketId() != null ? t.getTicketId() : t.getId());
            h.tvTitle.setText(fallbackTitle);
            String seats = "Ghế: " + (t.getSeatNumbers() != null ? android.text.TextUtils.join(", ", t.getSeatNumbers()) : "-");
            h.tvSeats.setText(seats);
            h.tvStatus.setText("Trạng thái: " + (t.getStatus() != null ? t.getStatus() : "-"));
            h.tvAmount.setText(String.format("%,.0f₫", (t.getTotalAmount() > 0 ? t.getTotalAmount() : t.getTotalPrice())));

            String stRaw = t.getStatus() != null ? t.getStatus().toLowerCase() : "";
            boolean confirmed = "confirmed".equals(stRaw) || "paid".equals(stRaw);
            boolean pending = "pending".equals(stRaw);
            boolean refunded = "refunded".equals(stRaw);
            boolean expired = "expired".equals(stRaw);

            // Nút QR chỉ hiện cho vé đã thanh toán / confirmed
            h.btnQr.setVisibility(confirmed ? View.VISIBLE : View.GONE);
            h.btnQr.setOnClickListener(v -> {
                if (confirmed) {
                    showTicketQr(t.getId());
                } else if (pending) {
                    Toast.makeText(MyTicketsActivity.this, "Vé đang chờ thanh toán, hãy thanh toán trong chi tiết vé", Toast.LENGTH_SHORT).show();
                } else if (refunded) {
                    Toast.makeText(MyTicketsActivity.this, "Vé đã được hoàn tiền, không có QR", Toast.LENGTH_SHORT).show();
                } else if (expired) {
                    Toast.makeText(MyTicketsActivity.this, "Vé đã hết hạn, không thể sử dụng", Toast.LENGTH_SHORT).show();
                }
            });
            // chips
            String st = t.getStatus() != null ? t.getStatus() : "-";
            h.chipStatus.setText(st);
            if ("confirmed".equalsIgnoreCase(st)) {
                h.chipStatus.setBackgroundResource(R.drawable.bg_chip_teal);
            } else {
                h.chipStatus.setBackgroundResource(R.drawable.bg_chip_orange);
            }
            String method = t.getPaymentMethod() != null ? t.getPaymentMethod() : (t.getPaymentStatus()!=null ? t.getPaymentStatus() : "-");
            h.chipMethod.setText(method);
            h.chipMethod.setBackgroundResource(R.drawable.bg_chip_teal);
            // Load extra details (movie title, poster, date/time/room) for richer UI similar to sample
            String tid = t.getId();
            if (tid != null) {
                Map<String, Object> cached = detailCache.get(tid);
                if (cached != null) {
                    bindDetailToItem(h, cached, fallbackTitle);
                } else {
                    ApiClient.getApiService(MyTicketsActivity.this).getTicketDetail(tid)
                            .enqueue(new retrofit2.Callback<ApiResponse<Map<String, Object>>>() {
                                @Override
                                public void onResponse(
                                        retrofit2.Call<ApiResponse<Map<String, Object>>> call,
                                        retrofit2.Response<ApiResponse<Map<String, Object>>> response
                                ) {
                                    if (response.isSuccessful()
                                            && response.body() != null
                                            && response.body().isSuccess()) {
                                        Map<String, Object> m = response.body().getData();
                                        if (m != null) {
                                            detailCache.put(tid, m);
                                            bindDetailToItem(h, m, fallbackTitle);
                                        }
                                    }
                                }

                                @Override
                                public void onFailure(
                                        retrofit2.Call<ApiResponse<Map<String, Object>>> call,
                                        Throwable t
                                ) {
                                    // ignore lỗi mạng, item vẫn hiển thị fallback
                                }
                            });
                }
            }
            // Open appropriate screen on item click
            h.itemView.setOnClickListener(v -> {
                try {
                    if (confirmed) {
                        // Vé đã thanh toán: mở màn check-in + QR
                        startActivity(TicketCheckinActivity.createIntent(MyTicketsActivity.this, t.getId()));
                    } else if (pending) {
                        // Vé đang chờ: mở chi tiết để thanh toán lại / hủy
                        Intent i = TicketDetailActivity.createIntent(MyTicketsActivity.this, t);
                        startActivity(i);
                    } else if (refunded) {
                        Toast.makeText(MyTicketsActivity.this, "Vé đã được hoàn tiền", Toast.LENGTH_SHORT).show();
                    } else if (expired) {
                        Toast.makeText(MyTicketsActivity.this, "Vé đã hết hạn", Toast.LENGTH_SHORT).show();
                    } else {
                        // Trạng thái khác: cứ mở màn chi tiết đơn giản
                        Intent i = TicketDetailActivity.createIntent(MyTicketsActivity.this, t);
                        startActivity(i);
                    }
                } catch (Exception ignore) {}
            });
        }
        @Override public int getItemCount() { return items != null ? items.size() : 0; }
        class VH extends RecyclerView.ViewHolder {
            TextView tvTitle, tvSeats, tvStatus, tvAmount; ImageView btnQr; TextView chipStatus, chipMethod; ImageView imgPoster; TextView tvSubtitle;
            VH(View v) { super(v);
                tvTitle = v.findViewById(R.id.tvTicketTitle);
                tvSeats = v.findViewById(R.id.tvTicketSeats);
                tvStatus = v.findViewById(R.id.tvTicketStatus);
                tvAmount = v.findViewById(R.id.tvTicketAmount);
                btnQr = v.findViewById(R.id.btnShowQr);
                chipStatus = v.findViewById(R.id.chipStatus);
                chipMethod = v.findViewById(R.id.chipMethod);
                imgPoster = v.findViewById(R.id.imgPosterThumb);
                tvSubtitle = v.findViewById(R.id.tvSubtitle);
            }
        }
        private void bindDetailToItem(VH h, Map<String, Object> m, String fallbackTitle) {
            try {
                String movieTitle = str(deep(m, "movie", "title"));
                if (movieTitle == null) movieTitle = str(m.get("movieTitle"));
                if (movieTitle == null) movieTitle = str(m.get("title"));
                if (movieTitle != null) h.tvTitle.setText(movieTitle); else h.tvTitle.setText(fallbackTitle);
                String poster = str(deep(m, "movie", "posterUrl"));
                if (poster == null) poster = str(m.get("posterUrl"));
                if (poster != null && h.imgPoster != null && poster.startsWith("http")) {
                    try { Glide.with(MyTicketsActivity.this).load(poster).into(h.imgPoster); } catch (Exception ignore) {}
                }
                String cinema = str(deep(m, "cinema", "name"));
                if (cinema == null) cinema = str(m.get("cinemaName"));
                String room = str(deep(m, "room", "name"));
                String date = str(m.get("date")); if (date == null) date = str(deep(m, "schedule", "date"));
                String time = str(m.get("time")); if (time == null) time = str(deep(m, "schedule", "time"));
                String subtitle = joinNonNull(joinNonNull(date, time, " • "), room != null ? (cinema != null ? cinema + " - " + room : room) : cinema, " • ");
                if (h.tvSubtitle != null && subtitle != null && !subtitle.isEmpty()) h.tvSubtitle.setText(subtitle);
            } catch (Exception ignore) {}
        }
        private String str(Object o){ return o==null? null : String.valueOf(o); }
        private Object deep(Map<String,Object> m, String k1, String k2){ try { Object a = m.get(k1); if (a instanceof Map) return ((Map)a).get(k2); } catch(Exception ignore){} return null; }
        private String joinNonNull(String a, String b, String sep){ if (a==null && b==null) return ""; if (a==null) return b; if (b==null) return a; return a+sep+b; }
    }

    private void showTicketQr(String ticketId) {
        ApiService api = ApiClient.getApiService(this);
        api.getTicketQr(ticketId).enqueue(new retrofit2.Callback<ApiResponse<Map<String, Object>>>() {
            @Override public void onResponse(retrofit2.Call<ApiResponse<Map<String, Object>>> call, retrofit2.Response<ApiResponse<Map<String, Object>>> response) {
                if (response.isSuccessful() && response.body() != null && response.body().isSuccess()) {
                    Map<String, Object> data = response.body().getData();
                    String qrContent = data != null ? String.valueOf(data.get("qrContent")) : null;
                    if (qrContent == null || qrContent.equals("null")) {
                        Toast.makeText(MyTicketsActivity.this, "Không có QR cho vé này", Toast.LENGTH_SHORT).show();
                        return;
                    }
                    showQrDialog(qrContent);
                } else {
                    Toast.makeText(MyTicketsActivity.this, "Không lấy được QR vé", Toast.LENGTH_SHORT).show();
                }
            }
            @Override public void onFailure(retrofit2.Call<ApiResponse<Map<String, Object>>> call, Throwable t) {
                Toast.makeText(MyTicketsActivity.this, "Lỗi mạng: " + t.getMessage(), Toast.LENGTH_SHORT).show();
            }
        });
    }

    private void showQrDialog(String content) {
        android.app.AlertDialog.Builder b = new android.app.AlertDialog.Builder(this);
        android.view.View v = getLayoutInflater().inflate(R.layout.dialog_qr, null, false);
        android.widget.ImageView img = v.findViewById(R.id.imgQrDialog);
        try {
            com.journeyapps.barcodescanner.BarcodeEncoder encoder = new com.journeyapps.barcodescanner.BarcodeEncoder();
            android.graphics.Bitmap bmp = encoder.encodeBitmap(content, com.google.zxing.BarcodeFormat.QR_CODE, 700, 700);
            img.setImageBitmap(bmp);
        } catch (Exception e) {
            Toast.makeText(this, "Lỗi hiển thị QR", Toast.LENGTH_SHORT).show();
        }
        b.setView(v);
        b.setPositiveButton("Đóng", (d, w) -> d.dismiss());
        b.show();
    }
}
