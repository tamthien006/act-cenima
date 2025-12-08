package vchung.ph59842.app_datve;

import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.os.Bundle;
import android.view.View;
import android.widget.Button;
import android.widget.ImageView;
import android.widget.TextView;
import android.widget.Toast;

import androidx.appcompat.app.AppCompatActivity;

import com.google.gson.Gson;
import com.google.zxing.BarcodeFormat;
import com.journeyapps.barcodescanner.BarcodeEncoder;

import java.util.List;
import java.util.Map;

import vchung.ph59842.app_datve.api.ApiClient;
import vchung.ph59842.app_datve.api.ApiService;
import vchung.ph59842.app_datve.models.ApiResponse;
import vchung.ph59842.app_datve.models.Ticket;

public class TicketDetailActivity extends AppCompatActivity {

    private static final String EXTRA_TICKET_JSON = "ticket";

    private TextView tvMovieTitle;
    private TextView tvShowtime;
    private TextView tvCinema;
    private TextView tvSeats;
    private TextView tvTotal;
    private TextView tvStatus;
    private ImageView imgQr;
    private Button btnPayAgain;
    private Button btnCancelTicket;
    private ImageView btnBack;

    private Ticket ticket;

    public static Intent createIntent(Context context, Ticket ticket) {
        Intent intent = new Intent(context, TicketDetailActivity.class);
        if (ticket != null) {
            intent.putExtra(EXTRA_TICKET_JSON, new Gson().toJson(ticket));
        }
        return intent;
    }

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_ticket_detail);

        tvMovieTitle = findViewById(R.id.tvDetailMovieTitle);
        tvShowtime = findViewById(R.id.tvDetailShowtime);
        tvCinema = findViewById(R.id.tvDetailCinema);
        tvSeats = findViewById(R.id.tvDetailSeats);
        tvTotal = findViewById(R.id.tvDetailTotal);
        tvStatus = findViewById(R.id.tvDetailStatus);
        imgQr = findViewById(R.id.imgTicketQr);
        btnPayAgain = findViewById(R.id.btnPayAgain);
        btnCancelTicket = findViewById(R.id.btnCancelTicket);
        btnBack = findViewById(R.id.btnBackDetail);

        String ticketJson = getIntent().getStringExtra(EXTRA_TICKET_JSON);
        if (ticketJson != null) {
            ticket = new Gson().fromJson(ticketJson, Ticket.class);
        }

        if (ticket == null || ticket.getId() == null) {
            Toast.makeText(this, "Không có thông tin vé", Toast.LENGTH_SHORT).show();
            finish();
            return;
        }

        bindTicketInfo();
        loadShowtime();   // lấy thời gian chiếu từ /tickets/{id}
        setupActions();
    }

    private void bindTicketInfo() {
        // Tên phim
        String title = null;
        try {
            Ticket.MovieSummary m = ticket.getMovie();
            if (m != null) title = m.getTitle();
        } catch (Exception ignore) {}
        if (title == null || title.isEmpty()) title = "Vé phim";
        tvMovieTitle.setText(title);

        // Thời gian: tạm để --, sẽ được load ở loadShowtime()
        tvShowtime.setText("--");

        // Phòng chiếu
        String roomName = null;
        try {
            Ticket.RoomSummary r = ticket.getRoom();
            if (r != null) roomName = r.getName();
        } catch (Exception ignore) {}
        if (roomName == null || roomName.isEmpty()) roomName = "Rạp chưa xác định";
        tvCinema.setText(roomName);

        // Ghế
        try {
            List<String> seats = ticket.getSeatNumbers();
            if (seats != null && !seats.isEmpty()) {
                tvSeats.setText("Ghế: " + android.text.TextUtils.join(", ", seats));
            } else {
                tvSeats.setText("Ghế: --");
            }
        } catch (Exception ignore) {
            tvSeats.setText("Ghế: --");
        }

        // Tổng tiền
        double total = 0;
        try {
            total = ticket.getTotalAmount() > 0 ? ticket.getTotalAmount() : ticket.getFinalPrice();
            if (total <= 0) total = ticket.getTotalPrice();
        } catch (Exception ignore) {}
        tvTotal.setText(String.format(java.util.Locale.getDefault(), "%,.0f₫", total));

        // Trạng thái
        String status = ticket.getStatus();
        if (status == null) status = "";
        String statusLabel;
        if ("cancelled".equalsIgnoreCase(status)) {
            statusLabel = "Đã hủy";
        } else if ("pending".equalsIgnoreCase(status)) {
            statusLabel = "Đang chờ thanh toán";
        } else if ("confirmed".equalsIgnoreCase(status) || "paid".equalsIgnoreCase(status)) {
            statusLabel = "Đã thanh toán";
        } else {
            statusLabel = status;
        }
        tvStatus.setText(statusLabel);

        // Ẩn/hiện QR + nút theo trạng thái
        if ("confirmed".equalsIgnoreCase(status) || "paid".equalsIgnoreCase(status)) {
            loadTicketQr();
            btnPayAgain.setVisibility(View.GONE);
            btnCancelTicket.setVisibility(View.GONE);
        } else if ("pending".equalsIgnoreCase(status)) {
            imgQr.setVisibility(View.GONE);
            btnPayAgain.setVisibility(View.VISIBLE);
            btnCancelTicket.setVisibility(View.VISIBLE);
        } else if ("cancelled".equalsIgnoreCase(status)) {
            imgQr.setVisibility(View.GONE);
            btnPayAgain.setVisibility(View.GONE);
            btnCancelTicket.setVisibility(View.GONE);
        } else {
            imgQr.setVisibility(View.GONE);
        }
    }

    // Gọi /tickets/{id} để lấy date + time, hiển thị lên tvShowtime
    private void loadShowtime() {
        if (ticket == null || ticket.getId() == null) return;

        ApiService api = ApiClient.getApiService(this);
        api.getTicketDetail(ticket.getId())
                .enqueue(new retrofit2.Callback<ApiResponse<Map<String, Object>>>() {
                    @Override
                    public void onResponse(
                            retrofit2.Call<ApiResponse<Map<String, Object>>> call,
                            retrofit2.Response<ApiResponse<Map<String, Object>>> response
                    ) {
                        if (!response.isSuccessful()
                                || response.body() == null
                                || !response.body().isSuccess()) {
                            return;
                        }

                        Map<String, Object> data = response.body().getData();
                        if (data == null) return;

                        try {
                            Object d = data.get("date");
                            Object t = data.get("time");
                            String dateStr = d != null ? String.valueOf(d) : null;
                            String timeStr = t != null ? String.valueOf(t) : null;

                            if (timeStr != null && !timeStr.isEmpty()
                                    && dateStr != null && !dateStr.isEmpty()) {
                                tvShowtime.setText(timeStr + " · " + dateStr);
                            } else if (dateStr != null && !dateStr.isEmpty()) {
                                tvShowtime.setText(dateStr);
                            }
                        } catch (Exception ignore) {
                        }
                    }

                    @Override
                    public void onFailure(
                            retrofit2.Call<ApiResponse<Map<String, Object>>> call,
                            Throwable t
                    ) {
                        // giữ nguyên "--" nếu lỗi mạng
                    }
                });
    }

    private void setupActions() {
        btnBack.setOnClickListener(v -> finish());

        btnPayAgain.setOnClickListener(v -> {
            Intent i = new Intent(TicketDetailActivity.this, PaymentActivity.class);
            i.putExtra("ticket", new Gson().toJson(ticket));
            startActivity(i);
        });

        btnCancelTicket.setOnClickListener(v -> {
            ApiService api = ApiClient.getApiService(TicketDetailActivity.this);
            api.cancelTicket(ticket.getId()).enqueue(new retrofit2.Callback<ApiResponse<Void>>() {
                @Override
                public void onResponse(retrofit2.Call<ApiResponse<Void>> call,
                                       retrofit2.Response<ApiResponse<Void>> response) {
                    if (response.isSuccessful()
                            && response.body() != null
                            && response.body().isSuccess()) {
                        Toast.makeText(TicketDetailActivity.this, "Đã hủy vé", Toast.LENGTH_SHORT).show();
                        ticket.setStatus("cancelled");
                        bindTicketInfo();
                    } else {
                        String msg = "Hủy vé thất bại";
                        try {
                            if (response.body() != null && response.body().getMessage() != null) {
                                msg = response.body().getMessage();
                            }
                        } catch (Exception ignore) {}
                        Toast.makeText(TicketDetailActivity.this, msg, Toast.LENGTH_SHORT).show();
                    }
                }

                @Override
                public void onFailure(retrofit2.Call<ApiResponse<Void>> call, Throwable t) {
                    Toast.makeText(TicketDetailActivity.this, "Lỗi mạng khi hủy vé", Toast.LENGTH_SHORT).show();
                }
            });
        });
    }

    private void loadTicketQr() {
        try {
            ApiService api = ApiClient.getApiService(this);
            api.getTicketQr(ticket.getId())
                    .enqueue(new retrofit2.Callback<ApiResponse<Map<String, Object>>>() {
                        @Override
                        public void onResponse(
                                retrofit2.Call<ApiResponse<Map<String, Object>>> call,
                                retrofit2.Response<ApiResponse<Map<String, Object>>> response
                        ) {
                            if (!response.isSuccessful()
                                    || response.body() == null
                                    || !response.body().isSuccess()) {
                                return;
                            }
                            Map<String, Object> data = response.body().getData();
                            if (data != null) {
                                Object content = data.get("qrContent");
                                if (content == null) content = data.get("content");
                                if (content != null) {
                                    renderQr(String.valueOf(content));
                                }
                            }
                        }

                        @Override
                        public void onFailure(
                                retrofit2.Call<ApiResponse<Map<String, Object>>> call,
                                Throwable t
                        ) {
                            // không hiển thị QR nếu lỗi
                        }
                    });
        } catch (Exception ignore) {}
    }

    private void renderQr(String content) {
        if (imgQr == null || content == null || content.isEmpty()) return;
        try {
            BarcodeEncoder encoder = new BarcodeEncoder();
            Bitmap bmp = encoder.encodeBitmap(content, BarcodeFormat.QR_CODE, 600, 600);
            imgQr.setImageBitmap(bmp);
            imgQr.setVisibility(View.VISIBLE);
        } catch (Exception e) {
            imgQr.setVisibility(View.GONE);
        }
    }
}