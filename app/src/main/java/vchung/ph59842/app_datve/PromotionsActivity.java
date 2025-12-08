package vchung.ph59842.app_datve;

import android.content.Context;
import android.content.Intent;
import android.os.Bundle;
import android.view.View;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Button;

import androidx.activity.EdgeToEdge;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;

import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.List;
import java.util.Locale;
import java.util.TimeZone;

import vchung.ph59842.app_datve.api.ApiClient;
import vchung.ph59842.app_datve.api.ApiService;
import vchung.ph59842.app_datve.models.ApiResponse;
import vchung.ph59842.app_datve.models.Promotion;

public class PromotionsActivity extends AppCompatActivity {

    private LinearLayout listContainer;
    private TextView tvEmpty;
    private View tabAll, tabMovie, tabCombo, tabMember, tabOther;
    private View groupTabs;
    private String currentApplicable = null;
    private boolean isLoading = false;
    private java.util.Map<String, java.util.List<Promotion>> cache = new java.util.HashMap<>();
    private retrofit2.Call<ApiResponse<java.util.List<Promotion>>> currentCall;

    public static Intent createIntent(Context ctx) {
        return new Intent(ctx, PromotionsActivity.class);
    }

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        setContentView(R.layout.activity_promotions);

        ViewCompat.setOnApplyWindowInsetsListener(findViewById(R.id.promotionsRoot), (v, insets) -> {
            Insets sys = insets.getInsets(WindowInsetsCompat.Type.systemBars());
            v.setPadding(sys.left, sys.top, sys.right, sys.bottom);
            return insets;
        });

        View btnBack = findViewById(R.id.btnBack);
        if (btnBack != null) btnBack.setOnClickListener(v -> finish());

        listContainer = findViewById(R.id.promotionsContainer);
        tvEmpty = findViewById(R.id.tvNoPromotions);
        tabAll = findViewById(R.id.tabAll);
        tabMovie = findViewById(R.id.tabMovie);
        tabCombo = findViewById(R.id.tabCombo);
        tabMember = findViewById(R.id.tabMember);
        tabOther = findViewById(R.id.tabOther);
        groupTabs = findViewById(R.id.groupTabs);

        View.OnClickListener l = v -> {
            String applicable = null;
            if (v == tabMovie) applicable = "movie";
            else if (v == tabCombo) applicable = "combo";
            else if (v == tabMember) applicable = "membership";
            else if (v == tabOther) applicable = "other";
            selectTab(v);
            loadPromotions(applicable);
        };
        if (tabAll != null) tabAll.setOnClickListener(l);
        if (tabMovie != null) tabMovie.setOnClickListener(l);
        if (tabCombo != null) tabCombo.setOnClickListener(l);
        if (tabMember != null) tabMember.setOnClickListener(l);
        if (tabOther != null) tabOther.setOnClickListener(l);

        selectTab(tabAll);
        loadPromotions(null);
    }

    private void selectTab(View selected) {
        if (groupTabs == null) return;
        for (int i = 0; i < ((LinearLayout) groupTabs).getChildCount(); i++) {
            View child = ((LinearLayout) groupTabs).getChildAt(i);
            boolean on = child == selected;
            child.setBackgroundResource(on ? R.drawable.bg_tab_selected_red : R.drawable.bg_tab_unselected);
            if (child instanceof TextView) {
                ((TextView) child).setTextColor(getColor(on ? R.color.primary_red : R.color.neutral_text));
            }
        }
    }

    private void loadPromotions(String applicableTo) {
        // Normalize key
        String key = applicableTo == null ? "all" : applicableTo;

        // Render cached immediately to reduce perceived delay
        if (cache.containsKey(key)) {
            renderList(cache.get(key));
        } else {
            // show empty state placeholder until data comes
            renderList(null);
        }

        // Avoid duplicate fetches for same tab
        if (isLoading && key.equals(currentApplicable)) return;
        currentApplicable = key;

        // Cancel previous request if any
        if (currentCall != null && !currentCall.isCanceled()) {
            currentCall.cancel();
        }

        ApiService api = ApiClient.getApiService(this);
        currentCall = (applicableTo == null)
                ? api.getPromotions()
                : api.getActivePromotions(applicableTo);
        isLoading = true;
        currentCall.enqueue(new retrofit2.Callback<ApiResponse<List<Promotion>>>() {
            @Override
            public void onResponse(retrofit2.Call<ApiResponse<List<Promotion>>> call,
                                   retrofit2.Response<ApiResponse<List<Promotion>>> response) {
                isLoading = false;
                if (!key.equals(currentApplicable)) return; // stale
                if (response.isSuccessful() && response.body() != null && response.body().isSuccess()) {
                    java.util.List<Promotion> data = response.body().getData();
                    cache.put(key, data != null ? data : java.util.Collections.emptyList());
                    renderList(data);
                } else {
                    renderList(cache.getOrDefault(key, null));
                }
            }

            @Override
            public void onFailure(retrofit2.Call<ApiResponse<List<Promotion>>> call, Throwable t) {
                isLoading = false;
                if (!key.equals(currentApplicable)) return; // stale
                renderList(cache.getOrDefault(key, null));
            }
        });
    }

    private void renderList(List<Promotion> list) {
        if (listContainer == null) return;
        listContainer.removeAllViews();
        if (list == null || list.isEmpty()) {
            if (tvEmpty != null) tvEmpty.setVisibility(View.VISIBLE);
            return;
        }
        if (tvEmpty != null) tvEmpty.setVisibility(View.GONE);

        for (Promotion p : list) {
            View item = getLayoutInflater().inflate(R.layout.item_promotion, listContainer, false);
            TextView tvTitle = item.findViewById(R.id.tvPromotionTitle);
            TextView tvDesc = item.findViewById(R.id.tvPromotionDesc);
            TextView tvValue = item.findViewById(R.id.tvPromotionValue);
            TextView tvTime = item.findViewById(R.id.tvPromotionTime);
            Button btnRedeem = item.findViewById(R.id.btnRedeemPromotion);
            android.widget.ImageView ivBanner = item.findViewById(R.id.ivPromotionImage);

            if (tvTitle != null) tvTitle.setText(p.getName() != null ? p.getName() : p.getCode());
            if (tvDesc != null) tvDesc.setText(p.getDescription() != null ? p.getDescription() : "");
            if (tvValue != null) tvValue.setText(p.getFormattedDiscountValue());
            if (tvTime != null) tvTime.setText(formatRange(p.getStartDate(), p.getEndDate()));

            if (ivBanner != null) {
                String imageUrl = null;
                try {
                    java.lang.reflect.Field f = p.getClass().getDeclaredField("metadata");
                    f.setAccessible(true);
                    Object meta = f.get(p);
                    if (meta instanceof java.util.Map) {
                        Object val = ((java.util.Map<?,?>) meta).get("imageUrl");
                        if (val != null) imageUrl = String.valueOf(val);
                    }
                } catch (Exception ignored) {}
                if (imageUrl != null && !imageUrl.isEmpty()) {
                    com.bumptech.glide.Glide.with(PromotionsActivity.this)
                        .load(imageUrl)
                        .centerCrop()
                        .placeholder(R.color.voucher_gray)
                        .into(ivBanner);
                }
            }

            if (btnRedeem != null) {
                btnRedeem.setOnClickListener(v -> {
                    // Điều hướng sang màn Voucher và mở tab "Voucher của tôi"
                    Intent intent = VoucherActivity.createIntent(PromotionsActivity.this);
                    intent.putExtra("showMy", true);
                    startActivity(intent);
                });
            }
            listContainer.addView(item);
        }
    }

    private String formatRange(String start, String end) {
        try {
            SimpleDateFormat in = new SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'", Locale.US);
            in.setTimeZone(TimeZone.getTimeZone("UTC"));
            Date s = start != null ? in.parse(start) : null;
            Date e = end != null ? in.parse(end) : null;
            SimpleDateFormat out = new SimpleDateFormat("dd/MM/yyyy", Locale.getDefault());
            String sStr = s != null ? out.format(s) : "";
            String eStr = e != null ? out.format(e) : "";
            if (!sStr.isEmpty() && !eStr.isEmpty()) return sStr + " → " + eStr;
            if (!eStr.isEmpty()) return "Đến: " + eStr;
            return "";
        } catch (Exception ex) {
            return "";
        }
    }
}
