package vchung.ph59842.app_datve;

import android.content.Intent;
import android.graphics.Bitmap;
import android.net.Uri;
import android.os.Bundle;
import android.provider.MediaStore;
import android.view.View;
import android.widget.Button;
import android.widget.EditText;
import android.widget.ImageView;
import android.widget.RadioButton;
import android.widget.RadioGroup;
import android.widget.Spinner;
import android.widget.TextView;
import android.widget.Toast;

import androidx.annotation.Nullable;
import androidx.appcompat.app.AppCompatActivity;

import java.io.IOException;
import java.util.Calendar;

import vchung.ph59842.app_datve.api.ApiClient;
import vchung.ph59842.app_datve.api.ApiService;
import vchung.ph59842.app_datve.models.ApiResponse;
import vchung.ph59842.app_datve.models.User;

public class EditProfileActivity extends AppCompatActivity {

    private static final int REQ_PICK_IMAGE = 1001;

    private EditText etName;
    private EditText etPhone;
    private TextView tvEmail;
    private Spinner spDay;
    private Spinner spMonth;
    private Spinner spYear;
    private RadioGroup rgGender;
    private ImageView ivAvatar;
    private Button btnSave;

    private UserSession userSession;
    private User currentUser;

    public static Intent createIntent(android.content.Context ctx) {
        return new Intent(ctx, EditProfileActivity.class);
    }

    @Override
    protected void onCreate(@Nullable Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_edit_profile);

        userSession = new UserSession(this);
        currentUser = userSession.getUser();

        etName = findViewById(R.id.etProfileName);
        etPhone = findViewById(R.id.etProfilePhone);
        tvEmail = findViewById(R.id.tvProfileEmail);
        spDay = findViewById(R.id.spDay);
        spMonth = findViewById(R.id.spMonth);
        spYear = findViewById(R.id.spYear);
        rgGender = findViewById(R.id.rgProfileGender);
        ivAvatar = findViewById(R.id.ivProfileAvatar);
        btnSave = findViewById(R.id.btnSaveProfile);

        View btnBack = findViewById(R.id.btnBack);
        if (btnBack != null) btnBack.setOnClickListener(v -> finish());

        if (currentUser != null) {
            if (etName != null) etName.setText(currentUser.getName());
            if (etPhone != null) etPhone.setText(currentUser.getPhone());
            if (tvEmail != null) tvEmail.setText(currentUser.getEmail());
        }

        setupDobSpinners();
        restoreDobAndGender();

        if (ivAvatar != null) {
            ivAvatar.setOnClickListener(v -> pickImage());
        }

        if (btnSave != null) {
            btnSave.setOnClickListener(v -> saveProfile());
        }
    }

    private void setupDobSpinners() {
        if (spDay == null || spMonth == null || spYear == null) return;

        // Ngày 1-31
        String[] days = new String[31];
        for (int i = 0; i < 31; i++) {
            days[i] = String.valueOf(i + 1);
        }

        // Tháng 1-12
        String[] months = new String[12];
        for (int i = 0; i < 12; i++) {
            months[i] = String.valueOf(i + 1);
        }

        // Năm: 1950 - năm hiện tại
        int currentYear = Calendar.getInstance().get(Calendar.YEAR);
        int startYear = 1950;
        int yearCount = currentYear - startYear + 1;
        String[] years = new String[yearCount];
        for (int i = 0; i < yearCount; i++) {
            years[i] = String.valueOf(startYear + i);
        }

        android.widget.ArrayAdapter<String> dayAdapter = new android.widget.ArrayAdapter<>(
                this,
                android.R.layout.simple_spinner_dropdown_item,
                days
        );
        android.widget.ArrayAdapter<String> monthAdapter = new android.widget.ArrayAdapter<>(
                this,
                android.R.layout.simple_spinner_dropdown_item,
                months
        );
        android.widget.ArrayAdapter<String> yearAdapter = new android.widget.ArrayAdapter<>(
                this,
                android.R.layout.simple_spinner_dropdown_item,
                years
        );

        spDay.setAdapter(dayAdapter);
        spMonth.setAdapter(monthAdapter);
        spYear.setAdapter(yearAdapter);

        // Có thể set default = hôm nay
        Calendar c = Calendar.getInstance();
        spDay.setSelection(c.get(Calendar.DAY_OF_MONTH) - 1);
        spMonth.setSelection(c.get(Calendar.MONTH));
        spYear.setSelection(currentYear - startYear);
    }

    private void restoreDobAndGender() {
        if (userSession == null) return;

        // Khôi phục ngày sinh nếu đã lưu
        String dob = userSession.getDob();
        if (dob != null && spDay != null && spMonth != null && spYear != null) {
            String[] parts = dob.split("/");
            if (parts.length == 3) {
                try {
                    int d = Integer.parseInt(parts[0]);
                    int m = Integer.parseInt(parts[1]);
                    int y = Integer.parseInt(parts[2]);

                    if (d >= 1 && d <= spDay.getCount()) {
                        spDay.setSelection(d - 1);
                    }
                    if (m >= 1 && m <= spMonth.getCount()) {
                        spMonth.setSelection(m - 1);
                    }
                    // Tìm index của năm trong spinner
                    for (int i = 0; i < spYear.getCount(); i++) {
                        String item = (String) spYear.getItemAtPosition(i);
                        if (item.equals(String.valueOf(y))) {
                            spYear.setSelection(i);
                            break;
                        }
                    }
                } catch (NumberFormatException ignored) {
                }
            }
        }

        // Khôi phục giới tính
        String gender = userSession.getGender();
        if (gender != null && rgGender != null) {
            int idToCheck = -1;
            if ("male".equalsIgnoreCase(gender)) {
                idToCheck = R.id.rbGenderMale;
            } else if ("female".equalsIgnoreCase(gender)) {
                idToCheck = R.id.rbGenderFemale;
            } else if ("other".equalsIgnoreCase(gender)) {
                idToCheck = R.id.rbGenderOther;
            }
            if (idToCheck != -1) {
                rgGender.check(idToCheck);
            }
        }
    }

    private void pickImage() {
        Intent intent = new Intent(Intent.ACTION_PICK, MediaStore.Images.Media.EXTERNAL_CONTENT_URI);
        startActivityForResult(intent, REQ_PICK_IMAGE);
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, @Nullable Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == REQ_PICK_IMAGE && resultCode == RESULT_OK && data != null && data.getData() != null) {
            Uri uri = data.getData();
            try {
                Bitmap bmp = MediaStore.Images.Media.getBitmap(getContentResolver(), uri);
                if (ivAvatar != null) ivAvatar.setImageBitmap(bmp);
                // TODO: upload avatar to server and save URL to user
            } catch (IOException e) {
                e.printStackTrace();
            }
        }
    }

    private void saveProfile() {
        if (etName == null || etPhone == null) return;

        String name = etName.getText().toString().trim();
        String phone = etPhone.getText().toString().trim();

        if (name.isEmpty()) {
            Toast.makeText(this, "Vui lòng nhập họ tên", Toast.LENGTH_SHORT).show();
            return;
        }

        if (currentUser == null) {
            currentUser = new User();
        }
        currentUser.setName(name);
        currentUser.setPhone(phone);

        // Lưu ngày sinh & giới tính local qua UserSession
        if (spDay != null && spMonth != null && spYear != null && userSession != null) {
            String day = (String) spDay.getSelectedItem();
            String month = (String) spMonth.getSelectedItem();
            String year = (String) spYear.getSelectedItem();
            String dob = String.format("%02d/%02d/%s",
                    Integer.parseInt(day),
                    Integer.parseInt(month),
                    year);
            userSession.setDob(dob);
        }

        if (rgGender != null && userSession != null) {
            int checkedId = rgGender.getCheckedRadioButtonId();
            String gender = null;
            if (checkedId == R.id.rbGenderMale) {
                gender = "male";
            } else if (checkedId == R.id.rbGenderFemale) {
                gender = "female";
            } else if (checkedId == R.id.rbGenderOther) {
                gender = "other";
            }
            if (gender != null) {
                userSession.setGender(gender);
            }
        }

        // Gọi API cập nhật hồ sơ
        ApiService api = ApiClient.getApiService(this);
        api.updateProfile(currentUser).enqueue(new retrofit2.Callback<ApiResponse<User>>() {
            @Override
            public void onResponse(retrofit2.Call<ApiResponse<User>> call,
                                   retrofit2.Response<ApiResponse<User>> response) {
                if (response.isSuccessful() && response.body() != null && response.body().isSuccess()) {
                    User updated = response.body().getData();
                    if (updated != null) {
                        currentUser = updated;
                        userSession.updateUser(updated);
                    } else {
                        userSession.updateUser(currentUser);
                    }
                    Toast.makeText(EditProfileActivity.this, "Cập nhật hồ sơ thành công", Toast.LENGTH_SHORT).show();
                    setResult(RESULT_OK);
                    finish();
                } else {
                    Toast.makeText(EditProfileActivity.this, "Không thể cập nhật hồ sơ", Toast.LENGTH_SHORT).show();
                }
            }

            @Override
            public void onFailure(retrofit2.Call<ApiResponse<User>> call, Throwable t) {
                Toast.makeText(EditProfileActivity.this, "Lỗi mạng: " + t.getMessage(), Toast.LENGTH_SHORT).show();
            }
        });
    }
}
