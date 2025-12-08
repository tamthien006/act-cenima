package vchung.ph59842.app_datve;

import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.os.Bundle;
import android.view.View;
import android.widget.ImageView;
import android.widget.ProgressBar;
import android.widget.TextView;
import android.widget.Toast;

import androidx.appcompat.app.AppCompatActivity;

import com.google.zxing.BarcodeFormat;
import com.journeyapps.barcodescanner.BarcodeEncoder;
import com.bumptech.glide.Glide;

import java.util.Map;
import java.util.List;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

import vchung.ph59842.app_datve.api.ApiClient;
import vchung.ph59842.app_datve.api.ApiService;
import vchung.ph59842.app_datve.models.ApiResponse;

public class TicketCheckinActivity extends AppCompatActivity {
    private static final String EXTRA_TICKET_ID = "ticketId";

    public static Intent createIntent(Context ctx, String ticketId){
        Intent i = new Intent(ctx, TicketCheckinActivity.class);
        i.putExtra(EXTRA_TICKET_ID, ticketId);
        return i;
    }

    private ImageView imgQr;
    private ImageView imgPoster;
    private TextView tvBarcode, tvTitle, tvSuccess;
    private TextView tvMovieTitle, tvCinemaRoom, tvShowTime, tvSeats, tvTotal, tvMethodStatus, tvBookedAt;
    private android.widget.Button btnDownloadTicket, btnShareTicket, btnGoHome;
    private ProgressBar progress;
    private String ticketId;

    @Override protected void onCreate(Bundle savedInstanceState){
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_ticket_checkin);
        findViewById(R.id.btnBackGeneric).setOnClickListener(v -> finish());
        imgQr = findViewById(R.id.imgQrCheckin);
        imgPoster = findViewById(R.id.imgPoster);
        tvBarcode = findViewById(R.id.tvBarcodeValue);
        tvTitle = findViewById(R.id.tvCheckinTitle);
        tvSuccess = findViewById(R.id.tvSuccess);
        tvMovieTitle = findViewById(R.id.tvMovieTitle);
        tvCinemaRoom = findViewById(R.id.tvCinemaRoom);
        tvShowTime = findViewById(R.id.tvShowTime);
        tvSeats = findViewById(R.id.tvSeats);
        tvTotal = findViewById(R.id.tvTotal);
        tvMethodStatus = findViewById(R.id.tvMethodStatus);
        tvBookedAt = findViewById(R.id.tvBookedAt);
        btnDownloadTicket = findViewById(R.id.btnDownloadTicket);
        btnShareTicket = findViewById(R.id.btnShareTicket);
        btnGoHome = findViewById(R.id.btnGoHome);
        progress = findViewById(R.id.progressCheckin);
        ticketId = getIntent().getStringExtra(EXTRA_TICKET_ID);
        if (ticketId == null || ticketId.isEmpty()){
            Toast.makeText(this, "Thiếu mã vé", Toast.LENGTH_SHORT).show();
            finish();
            return;
        }
        tvTitle.setText("Mã check-in cho vé " + ticketId);
        wireActions();
        loadQr();
        loadTicketDetail();
    }

    private void loadQr(){
        try {
            progress.setVisibility(View.VISIBLE);
            ApiService api = ApiClient.getApiService(this);
            retrofit2.Call<okhttp3.ResponseBody> call = api.getTicketQrImage(ticketId);
            call.enqueue(new retrofit2.Callback<okhttp3.ResponseBody>() {
                @Override public void onResponse(retrofit2.Call<okhttp3.ResponseBody> call, retrofit2.Response<okhttp3.ResponseBody> response) {
                    if (!response.isSuccessful() || response.body()==null) { fetchQrContentFallback(); return; }
                    try {
                        byte[] bytes = response.body().bytes();
                        final Bitmap bmp = BitmapFactory.decodeByteArray(bytes, 0, bytes.length);
                        runOnUiThread(() -> {
                            progress.setVisibility(View.GONE);
                            if (bmp != null && imgQr != null) imgQr.setImageBitmap(bmp);
                        });
                    } catch (Exception ex) {
                        fetchQrContentFallback();
                    }
                }
                @Override public void onFailure(retrofit2.Call<okhttp3.ResponseBody> call, Throwable t) {
                    fetchQrContentFallback();
                }
            });
        } catch (Exception e) { fetchQrContentFallback(); }
    }

    private void fetchQrContentFallback(){
        ApiService api = ApiClient.getApiService(this);
        api.getTicketQr(ticketId).enqueue(new retrofit2.Callback<ApiResponse<Map<String, Object>>>() {
            @Override public void onResponse(retrofit2.Call<ApiResponse<Map<String, Object>>> call, retrofit2.Response<ApiResponse<Map<String, Object>>> response) {
                progress.setVisibility(View.GONE);
                if (response.isSuccessful() && response.body()!=null && response.body().isSuccess()){
                    Map<String,Object> data = response.body().getData();
                    String qrContent = data!=null? String.valueOf(data.get("qrContent")) : null;
                    String barcode = data!=null? String.valueOf(data.get("barcode")) : null;
                    if (barcode != null && !"null".equals(barcode)) tvBarcode.setText(barcode);
                    renderQr(qrContent);
                } else {
                    // Final fallback: render local QR from ticketId
                    try { renderQr(makeLocalQrPayload()); } catch (Exception ignore) {}
                }
            }
            @Override public void onFailure(retrofit2.Call<ApiResponse<Map<String, Object>>> call, Throwable t) {
                progress.setVisibility(View.GONE);
                try { renderQr(makeLocalQrPayload()); } catch (Exception ignore) {}
            }
        });
    }

    private String makeLocalQrPayload() {
        try {
            org.json.JSONObject o = new org.json.JSONObject();
            o.put("type", "ticket");
            o.put("ver", 1);
            o.put("ticketId", ticketId);
            o.put("ts", System.currentTimeMillis()/1000);
            return o.toString();
        } catch (Exception e) { return ticketId; }
    }

    private void renderQr(String content){
        if (content == null || content.isEmpty()) return;
        try {
            BarcodeEncoder encoder = new BarcodeEncoder();
            Bitmap bmp = encoder.encodeBitmap(content, BarcodeFormat.QR_CODE, 700, 700);
            imgQr.setImageBitmap(bmp);
        } catch (Exception ignore) {}
    }

    private void wireActions() {
        if (btnGoHome != null) {
            btnGoHome.setOnClickListener(v -> {
                try {
                    Intent i = new Intent(TicketCheckinActivity.this, MainActivity.class);
                    i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TASK);
                    startActivity(i);
                } catch (Exception ignore) {}
            });
        }
        if (btnShareTicket != null) {
            btnShareTicket.setOnClickListener(v -> {
                try {
                    android.content.Intent share = new android.content.Intent(android.content.Intent.ACTION_SEND);
                    share.setType("text/plain");
                    share.putExtra(android.content.Intent.EXTRA_TEXT, "Mã vé: " + ticketId);
                    startActivity(android.content.Intent.createChooser(share, "Chia sẻ vé"));
                } catch (Exception ignore) {}
            });
        }
        if (btnDownloadTicket != null) {
            btnDownloadTicket.setOnClickListener(v -> {
                Toast.makeText(this, "Đang tải vé…", Toast.LENGTH_SHORT).show();
                // TODO: Implement real download/export PDF if backend supports
            });
        }
    }

    private void loadTicketDetail() {
        try {
            ApiService api = ApiClient.getApiService(this);
            api.getTicketDetail(ticketId)
                    .enqueue(new retrofit2.Callback<ApiResponse<Map<String, Object>>>() {
                        @Override
                        public void onResponse(
                                retrofit2.Call<ApiResponse<Map<String, Object>>> call,
                                retrofit2.Response<ApiResponse<Map<String, Object>>> response
                        ) {
                            if (response.isSuccessful()
                                    && response.body() != null
                                    && response.body().isSuccess()) {
                                Map<String, Object> data = response.body().getData();
                                if (data != null) {
                                    bindTicketInfo(data);
                                }
                            }
                        }

                        @Override
                        public void onFailure(
                                retrofit2.Call<ApiResponse<Map<String, Object>>> call,
                                Throwable t
                        ) {
                            // bỏ qua, màn vẫn có QR từ loadQr
                        }
                    });
        } catch (Exception ignore) {}
    }

    private void bindTicketInfo(Map<String, Object> t) {
        try {
            // Title
            String movieTitle = str(deep(t, "movie", "title"));
            if (movieTitle == null) movieTitle = str(t.get("movieTitle"));
            if (movieTitle == null) movieTitle = str(t.get("title"));
            // Poster
            String poster = str(deep(t, "movie", "posterUrl"));
            if (poster == null) poster = str(deep(t, "movie", "poster"));
            if (poster == null) poster = str(t.get("posterUrl"));
            if (poster == null) poster = str(t.get("poster"));
            String cinemaName = str(deep(t, "cinema", "name"));
            if (cinemaName == null) cinemaName = str(t.get("cinemaName"));
            String roomName = str(deep(t, "room", "name"));
            String date = str(t.get("date"));
            if (date == null) date = str(deep(t, "schedule", "date"));
            String time = str(t.get("time"));
            if (time == null) time = str(deep(t, "schedule", "time"));
            Object seatsObj = t.get("seats");
            String seats = null;
            if (seatsObj instanceof List) seats = android.text.TextUtils.join(", ", (List) seatsObj);
            else seats = str(t.get("seatNumbers"));
            Double total = num(t.get("finalPrice"));
            if (total == null) total = num(t.get("totalAmount"));
            // Prefer nested payment.method/status, fallback to legacy fields
            String method = null;
            try { Object pm = deep(t, "payment", "method"); if (pm != null) method = String.valueOf(pm); } catch (Exception ignore) {}
            if (method == null) method = str(t.get("paymentMethod"));
            String status = null;
            try { Object ps = deep(t, "payment", "status"); if (ps != null) status = String.valueOf(ps); } catch (Exception ignore) {}
            if (status == null) status = str(t.get("paymentStatus"));
            String ticketStatus = str(t.get("status"));
            String bookedAt = formatTime(t.get("createdAt"));

            if (tvMovieTitle!=null && movieTitle!=null) tvMovieTitle.setText(movieTitle);
            if (tvCinemaRoom!=null) tvCinemaRoom.setText(joinNonNull(cinemaName, roomName, " • "));
            if (tvShowTime!=null) tvShowTime.setText(joinNonNull(date, time, " • "));
            if (tvSeats!=null && seats!=null) tvSeats.setText("Ghế: " + seats);
            if (tvTotal!=null && total!=null) tvTotal.setText(String.format(Locale.getDefault(), "Tổng thanh toán: %,.0fđ", total));
            if (tvMethodStatus!=null) {
                String viStatus = status;
                if ("completed".equalsIgnoreCase(viStatus)) viStatus = "Hoàn tất";
                else if ("pending".equalsIgnoreCase(viStatus)) viStatus = "Đang chờ";
                else if ("failed".equalsIgnoreCase(viStatus)) viStatus = "Thất bại";
                // Also show ticket status when available
                String right = viStatus != null ? viStatus : ticketStatus;
                tvMethodStatus.setText(joinNonNull(method, right, " • "));
            }
            if (tvBookedAt!=null && bookedAt!=null) tvBookedAt.setText("Thời gian đặt: " + bookedAt);
            if (imgPoster!=null && poster!=null && poster.startsWith("http")) {
                try { Glide.with(this).load(poster).into(imgPoster); } catch (Exception ignore) {}
            }
        } catch (Exception ignore) {}
    }

    private String joinNonNull(String a, String b, String sep){
        if (a==null && b==null) return "";
        if (a==null) return b; if (b==null) return a; return a+sep+b;
    }
    private String str(Object o){ return o==null? null : String.valueOf(o); }
    private Double num(Object o){ try { if (o instanceof Number) return ((Number)o).doubleValue(); return Double.parseDouble(String.valueOf(o)); } catch(Exception e){ return null; } }
    private Object deep(Map<String,Object> m, String k1, String k2){ try { Object a = m.get(k1); if (a instanceof Map) return ((Map)a).get(k2); } catch(Exception ignore){} return null; }
    private String formatTime(Object o){
        try {
            if (o instanceof String) {
                java.time.Instant ins = java.time.Instant.parse((String)o);
                Date d = new Date(ins.toEpochMilli());
                return new SimpleDateFormat("HH:mm:ss dd/MM/yyyy", Locale.getDefault()).format(d);
            }
        } catch (Exception ignore) {}
        return null;
    }
}
