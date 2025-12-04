package vchung.ph59842.app_datve;

import android.content.Context;
import android.content.Intent;
import android.os.Bundle;
import android.view.LayoutInflater;
import android.view.View;
import android.view.inputmethod.InputMethodManager;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;

import androidx.appcompat.app.AppCompatActivity;
import androidx.recyclerview.widget.RecyclerView;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import vchung.ph59842.app_datve.api.ApiClient;
import vchung.ph59842.app_datve.api.ApiService;
import vchung.ph59842.app_datve.models.HelpMessage;
import vchung.ph59842.app_datve.models.HelpResponse;

public class HelpActivity extends AppCompatActivity {
    public static Intent createIntent(Context ctx){ return new Intent(ctx, HelpActivity.class); }

    private EditText etMessage;
    private View btnSend;
    private LinearLayout quickRepliesLayout;
    private View quickRepliesContainer;
    private View typingIndicator;
    private RecyclerView rvMessages;
    private HelpChatAdapter chatAdapter;
    private List<HelpMessage> messages;

    private final String[] QUICK_QUESTIONS = new String[]{
            "Ai đó có thể hỗ trợ tôi không?",
            "Bên mình có hỗ trợ trả góp không ạ?",
            "Giờ chiếu và giá vé hôm nay thế nào?",
            "Làm sao đổi hoặc huỷ vé đã đặt?"
    };

    @Override
    protected void onCreate(Bundle savedInstanceState){
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_help);
        findViewById(R.id.btnBackGeneric).setOnClickListener(v -> finish());

        etMessage = findViewById(R.id.etMessage);
        btnSend = findViewById(R.id.btnSend);
        quickRepliesLayout = findViewById(R.id.quickRepliesLayout);
        quickRepliesContainer = findViewById(R.id.quickRepliesContainer);
        typingIndicator = findViewById(R.id.typingIndicator);
        rvMessages = findViewById(R.id.rvMessages);

        messages = new ArrayList<>();
        chatAdapter = new HelpChatAdapter(messages);
        if (rvMessages != null) {
            rvMessages.setAdapter(chatAdapter);
        }

        setupQuickReplies();

        if (btnSend != null) {
            btnSend.setOnClickListener(v -> {
                String text = etMessage != null ? etMessage.getText().toString().trim() : "";
                if (text.isEmpty()) {
                    Toast.makeText(HelpActivity.this, "Vui lòng nhập câu hỏi", Toast.LENGTH_SHORT).show();
                    return;
                }
                sendQuestion(text);
                // Sau khi gửi xong thì xoá nội dung ô nhập
                if (etMessage != null) {
                    etMessage.setText("");
                }
            });
        }
    }

    private void setupQuickReplies() {
        if (quickRepliesLayout == null || QUICK_QUESTIONS.length == 0) return;
        LayoutInflater inflater = LayoutInflater.from(this);
        quickRepliesLayout.removeAllViews();
        for (String q : QUICK_QUESTIONS) {
            TextView chip = (TextView) inflater.inflate(R.layout.item_quick_reply, quickRepliesLayout, false);
            chip.setText(q);
            chip.setOnClickListener(v -> {
                // Quick reply: gửi trực tiếp, không cần đổ vào ô nhập
                sendQuestion(q);
            });
            quickRepliesLayout.addView(chip);
        }
        if (quickRepliesContainer != null) quickRepliesContainer.setVisibility(View.VISIBLE);
    }

    private void sendQuestion(String question) {
        if (typingIndicator != null) typingIndicator.setVisibility(View.VISIBLE);
        if (btnSend != null) btnSend.setEnabled(false);

        if (messages != null) {
            HelpMessage userMsg = new HelpMessage(question, true, "user", System.currentTimeMillis());
            messages.add(0, userMsg);
            if (chatAdapter != null) {
                chatAdapter.notifyItemInserted(0);
            }
            if (rvMessages != null) {
                rvMessages.scrollToPosition(0);
            }
        }

        try {
            ApiService api = ApiClient.getApiService(this);
            Map<String, String> body = new HashMap<>();
            body.put("message", question);

            api.askQuestion(body).enqueue(new retrofit2.Callback<HelpResponse>() {
                @Override
                public void onResponse(retrofit2.Call<HelpResponse> call, retrofit2.Response<HelpResponse> response) {
                    if (typingIndicator != null) typingIndicator.setVisibility(View.GONE);
                    if (btnSend != null) btnSend.setEnabled(true);

                    HelpResponse hr = response.body();
                    if (!response.isSuccessful() || hr == null || !hr.isSuccess()) {
                        Toast.makeText(HelpActivity.this, "Không nhận được câu trả lời", Toast.LENGTH_SHORT).show();
                        return;
                    }
                    String answer = hr.getAnswer();
                    if (answer == null || answer.isEmpty()) answer = "Xin lỗi, hiện chưa thể trả lời câu hỏi này.";

                    if (messages != null) {
                        HelpMessage botMsg = new HelpMessage(answer, false, hr.getSource(), System.currentTimeMillis());
                        messages.add(0, botMsg);
                        if (chatAdapter != null) {
                            chatAdapter.notifyItemInserted(0);
                        }
                        if (rvMessages != null) {
                            rvMessages.scrollToPosition(0);
                        }
                    }
                    hideKeyboard();
                }

                @Override
                public void onFailure(retrofit2.Call<HelpResponse> call, Throwable t) {
                    if (typingIndicator != null) typingIndicator.setVisibility(View.GONE);
                    if (btnSend != null) btnSend.setEnabled(true);
                    Toast.makeText(HelpActivity.this, "Lỗi mạng: " + t.getMessage(), Toast.LENGTH_SHORT).show();
                }
            });
        } catch (Exception e) {
            if (typingIndicator != null) typingIndicator.setVisibility(View.GONE);
            if (btnSend != null) btnSend.setEnabled(true);
            Toast.makeText(this, "Lỗi gửi câu hỏi", Toast.LENGTH_SHORT).show();
        }
    }

    private void hideKeyboard() {
        try {
            View view = getCurrentFocus();
            if (view != null) {
                InputMethodManager imm = (InputMethodManager) getSystemService(Context.INPUT_METHOD_SERVICE);
                if (imm != null) imm.hideSoftInputFromWindow(view.getWindowToken(), 0);
            }
        } catch (Exception ignore) {}
    }
}
