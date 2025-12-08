package vchung.ph59842.app_datve.models;

import com.google.gson.annotations.SerializedName;

public class HelpResponse {
    @SerializedName("success")
    private boolean success;
    
    @SerializedName("source")
    private String source;
    
    @SerializedName("answer")
    private String answer;
    
    @SerializedName("score")
    private double score;
    
    // Getters
    public boolean isSuccess() { return success; }
    public String getSource() { return source; }
    public String getAnswer() { return answer; }
    public double getScore() { return score; }
}
