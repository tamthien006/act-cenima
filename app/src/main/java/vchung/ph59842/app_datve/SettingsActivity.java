package vchung.ph59842.app_datve;

import android.content.Context;
import android.content.DialogInterface;
import android.content.Intent;
import android.os.Bundle;
import android.view.View;
import android.widget.TextView;

import androidx.appcompat.app.AlertDialog;
import androidx.appcompat.app.AppCompatActivity;

public class SettingsActivity extends AppCompatActivity {

    public static Intent createIntent(Context ctx){ return new Intent(ctx, SettingsActivity.class); }

    private AppSettings appSettings;
    private UserSession userSession;

    @Override
    protected void onCreate(Bundle savedInstanceState){
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_settings);

        appSettings = new AppSettings(this);
        userSession = new UserSession(this);

        findViewById(R.id.btnBackGeneric).setOnClickListener(v -> finish());

        View rowTheme = findViewById(R.id.rowTheme);
        View rowLanguage = findViewById(R.id.rowLanguage);
        View rowLogoutAll = findViewById(R.id.rowLogoutAll);
        View rowTwoFactor = findViewById(R.id.rowTwoFactor);
        View rowTerms = findViewById(R.id.rowTerms);
        View rowPrivacy = findViewById(R.id.rowPrivacy);
        View rowLicenses = findViewById(R.id.rowLicenses);
        View rowCinemaRules = findViewById(R.id.rowCinemaRules);

        TextView tvThemeSummary = findViewById(R.id.tvThemeSummary);
        TextView tvLanguageSummary = findViewById(R.id.tvLanguageSummary);

        // Cập nhật text tóm tắt ban đầu
        updateThemeSummary(tvThemeSummary);
        updateLanguageSummary(tvLanguageSummary);

        if (rowTheme != null) {
            rowTheme.setOnClickListener(v -> showThemeDialog(tvThemeSummary));
        }

        if (rowLanguage != null) {
            rowLanguage.setOnClickListener(v -> showLanguageDialog(tvLanguageSummary));
        }

        if (rowLogoutAll != null) {
            rowLogoutAll.setOnClickListener(v -> confirmLogoutAllDevices());
        }

        if (rowTwoFactor != null) {
            rowTwoFactor.setOnClickListener(v -> showInfoDialog(
                    "Xác thực 2 bước",
                    "Tính năng xác thực 2 bước sẽ được cập nhật trong các phiên bản sau."
            ));
        }

        if (rowTerms != null) {
            rowTerms.setOnClickListener(v -> showInfoDialog(
                    "Điều khoản sử dụng",
                    "Đây là nơi hiển thị Điều khoản sử dụng chi tiết của ứng dụng ACTCINEMA."
            ));
        }

        if (rowPrivacy != null) {
            rowPrivacy.setOnClickListener(v -> showInfoDialog(
                    "Chính sách bảo mật",
                    "Đây là nơi hiển thị Chính sách bảo mật về việc thu thập và sử dụng dữ liệu người dùng."
            ));
        }

        if (rowLicenses != null) {
            rowLicenses.setOnClickListener(v -> showInfoDialog(
                    "Giấy phép bên thứ ba",
                    "Danh sách thư viện mã nguồn mở và giấy phép tương ứng sẽ được hiển thị tại đây."
            ));
        }

        if (rowCinemaRules != null) {
            rowCinemaRules.setOnClickListener(v -> showInfoDialog(
                    "Quy tắc rạp phim",
                    "Quy tắc và nội quy rạp phim (giữ gìn trật tự, không quay phim, v.v.) sẽ được mô tả chi tiết ở đây."
            ));
        }
    }

    private void updateThemeSummary(TextView tvThemeSummary) {
        if (tvThemeSummary == null || appSettings == null) return;
        int mode = appSettings.getThemeMode();
        String text;
        switch (mode) {
            case AppSettings.THEME_LIGHT:
                text = "Chế độ sáng";
                break;
            case AppSettings.THEME_DARK:
                text = "Chế độ tối";
                break;
            case AppSettings.THEME_SYSTEM:
            default:
                text = "Theo hệ thống";
                break;
        }
        tvThemeSummary.setText(text);
    }

    private void updateLanguageSummary(TextView tvLanguageSummary) {
        if (tvLanguageSummary == null || appSettings == null) return;
        String lang = appSettings.getLanguage();
        if ("en".equalsIgnoreCase(lang)) {
            tvLanguageSummary.setText("Tiếng Anh (đang thử nghiệm)");
        } else {
            tvLanguageSummary.setText("Tiếng Việt");
        }
    }

    private void showThemeDialog(TextView tvThemeSummary) {
        final String[] items = {"Theo hệ thống", "Sáng", "Tối"};
        int current = appSettings != null ? appSettings.getThemeMode() : AppSettings.THEME_SYSTEM;

        new AlertDialog.Builder(this)
                .setTitle("Chọn chế độ hiển thị")
                .setSingleChoiceItems(items, current, null)
                .setPositiveButton("OK", (dialog, which) -> {
                    AlertDialog ad = (AlertDialog) dialog;
                    int selected = ad.getListView().getCheckedItemPosition();
                    if (appSettings != null) {
                        switch (selected) {
                            case 1:
                                appSettings.setThemeMode(AppSettings.THEME_LIGHT);
                                break;
                            case 2:
                                appSettings.setThemeMode(AppSettings.THEME_DARK);
                                break;
                            case 0:
                            default:
                                appSettings.setThemeMode(AppSettings.THEME_SYSTEM);
                                break;
                        }
                        AppSettings.applyTheme(this);
                        updateThemeSummary(tvThemeSummary);
                    }
                })
                .setNegativeButton("Hủy", null)
                .show();
    }

    private void showLanguageDialog(TextView tvLanguageSummary) {
        final String[] items = {"Tiếng Việt", "Tiếng Anh"};
        String lang = appSettings != null ? appSettings.getLanguage() : "vi";
        int currentIndex = "en".equalsIgnoreCase(lang) ? 1 : 0;

        new AlertDialog.Builder(this)
                .setTitle("Chọn ngôn ngữ")
                .setSingleChoiceItems(items, currentIndex, null)
                .setPositiveButton("OK", (dialog, which) -> {
                    AlertDialog ad = (AlertDialog) dialog;
                    int selected = ad.getListView().getCheckedItemPosition();
                    if (appSettings != null) {
                        if (selected == 1) {
                            appSettings.setLanguage("en");
                        } else {
                            appSettings.setLanguage("vi");
                        }
                        updateLanguageSummary(tvLanguageSummary);
                    }
                })
                .setNegativeButton("Hủy", null)
                .show();
    }

    private void confirmLogoutAllDevices() {
        new AlertDialog.Builder(this)
                .setTitle("Đăng xuất khỏi tất cả thiết bị")
                .setMessage("Bạn chắc chắn muốn đăng xuất khỏi tất cả thiết bị?")
                .setPositiveButton("Đăng xuất", (dialog, which) -> {
                    if (userSession != null) {
                        userSession.logout();
                    }
                    Intent i = new Intent(SettingsActivity.this, LoginActivity.class);
                    i.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TASK);
                    startActivity(i);
                    finish();
                })
                .setNegativeButton("Hủy", null)
                .show();
    }

    private void showInfoDialog(String title, String message) {
        new AlertDialog.Builder(this)
                .setTitle(title)
                .setMessage(message)
                .setPositiveButton("Đóng", (DialogInterface dialog, int which) -> dialog.dismiss())
                .show();
    }
}
