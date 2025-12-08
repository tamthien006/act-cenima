package vchung.ph59842.app_datve.models;

public class HelpMessage {
    private final String text;
    private final boolean isUser;
    private final String source;
    private final long timestamp;

    public HelpMessage(String text, boolean isUser, String source, long timestamp) {
        this.text = text;
        this.isUser = isUser;
        this.source = source;
        this.timestamp = timestamp;
    }

    public String getText() {
        return text;
    }

    public boolean isUser() {
        return isUser;
    }

    public String getSource() {
        return source;
    }

    public long getTimestamp() {
        return timestamp;
    }
}
