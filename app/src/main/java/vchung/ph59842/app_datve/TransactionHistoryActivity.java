package vchung.ph59842.app_datve;

import android.content.Context;
import android.content.Intent;
import android.os.Bundle;
import android.view.View;
import android.widget.ProgressBar;
import android.widget.TextView;
import android.widget.Toast;

import androidx.appcompat.app.AppCompatActivity;
import androidx.recyclerview.widget.LinearLayoutManager;
import androidx.recyclerview.widget.RecyclerView;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import vchung.ph59842.app_datve.api.ApiClient;
import vchung.ph59842.app_datve.api.ApiService;
import vchung.ph59842.app_datve.models.ApiResponse;

public class TransactionHistoryActivity extends AppCompatActivity {
    public static Intent createIntent(Context ctx){ return new Intent(ctx, TransactionHistoryActivity.class); }

    private RecyclerView recycler;
    private ProgressBar progress;
    private TxAdapter adapter;

    @Override protected void onCreate(Bundle savedInstanceState){
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_transaction_history);
        findViewById(R.id.btnBackGeneric).setOnClickListener(v -> finish());
        recycler = findViewById(R.id.recyclerTx);
        progress = findViewById(R.id.progressTx);
        recycler.setLayoutManager(new LinearLayoutManager(this));
        adapter = new TxAdapter(new ArrayList<>());
        recycler.setAdapter(adapter);
        loadTx();
    }

    private void loadTx(){
        String userId = new UserSession(this).getUserId();
        if (userId == null){ Toast.makeText(this, "Chưa đăng nhập", Toast.LENGTH_SHORT).show(); return; }
        progress.setVisibility(View.VISIBLE);
        ApiService api = ApiClient.getApiService(this);
        api.getUserPayments(userId, 1, 50).enqueue(new retrofit2.Callback<ApiResponse<List<Map<String,Object>>>>(){
            @Override public void onResponse(retrofit2.Call<ApiResponse<List<Map<String, Object>>>> call, retrofit2.Response<ApiResponse<List<Map<String, Object>>>> response) {
                progress.setVisibility(View.GONE);
                if (response.isSuccessful() && response.body()!=null && response.body().isSuccess()){
                    List<Map<String,Object>> data = response.body().getData();
                    adapter.setItems(data!=null?data:new ArrayList<>());
                } else {
                    Toast.makeText(TransactionHistoryActivity.this, "Không tải được lịch sử", Toast.LENGTH_SHORT).show();
                }
            }
            @Override public void onFailure(retrofit2.Call<ApiResponse<List<Map<String, Object>>>> call, Throwable t) {
                progress.setVisibility(View.GONE);
                Toast.makeText(TransactionHistoryActivity.this, "Lỗi mạng: "+t.getMessage(), Toast.LENGTH_SHORT).show();
            }
        });
    }

    static class TxAdapter extends RecyclerView.Adapter<TxAdapter.VH>{
        private List<Map<String,Object>> items;
        TxAdapter(List<Map<String,Object>> items){ this.items = items; }
        void setItems(List<Map<String,Object>> list){ this.items = list; notifyDataSetChanged(); }
        @Override public VH onCreateViewHolder(android.view.ViewGroup parent, int viewType){
            android.view.View v = android.view.LayoutInflater.from(parent.getContext()).inflate(R.layout.item_transaction, parent, false);
            return new VH(v);
        }
        @Override public void onBindViewHolder(VH h, int pos){
            Map<String,Object> it = items.get(pos);
            String method = String.valueOf(it.get("method"));
            String status = String.valueOf(it.get("status"));
            Object amt = it.get("amount");
            double a = 0; if (amt instanceof Number) a=((Number)amt).doubleValue();
            h.title.setText(String.format("%s • %s", method!=null?method:"-", status!=null?status:"-"));
            h.amount.setText(String.format("%,.0f₫", a));
            Object createdAt = it.get("createdAt");
            h.subtitle.setText(createdAt!=null?String.valueOf(createdAt):"");
        }
        @Override public int getItemCount(){ return items!=null?items.size():0; }
        static class VH extends RecyclerView.ViewHolder{
            TextView title, subtitle, amount;
            VH(View v){ super(v); title=v.findViewById(R.id.tvTxTitle); subtitle=v.findViewById(R.id.tvTxSubtitle); amount=v.findViewById(R.id.tvTxAmount);} }
    }
}
