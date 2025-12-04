package vchung.ph59842.app_datve;

import android.content.Context;
import android.content.SharedPreferences;

import androidx.appcompat.app.AppCompatDelegate;

public class AppSettings {
    private static final String PREF_NAME = "AppSettings";
    private static final String KEY_THEME_MODE = "theme_mode"; // 0 = system, 1 = light, 2 = dark
    private static final String KEY_LANGUAGE = "language"; // vi, en

    public static final int THEME_SYSTEM = 0;
    public static final int THEME_LIGHT = 1;
    public static final int THEME_DARK = 2;

    private final SharedPreferences prefs;

    public AppSettings(Context context) {
        this.prefs = context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE);
    }

    public int getThemeMode() {
        return prefs.getInt(KEY_THEME_MODE, THEME_SYSTEM);
    }

    public void setThemeMode(int mode) {
        prefs.edit().putInt(KEY_THEME_MODE, mode).apply();
    }

    public String getLanguage() {
        return prefs.getString(KEY_LANGUAGE, "vi");
    }

    public void setLanguage(String langCode) {
        if (langCode == null) langCode = "vi";
        prefs.edit().putString(KEY_LANGUAGE, langCode).apply();
    }

    public static void applyTheme(Context context) {
        AppSettings settings = new AppSettings(context);
        int mode = settings.getThemeMode();
        switch (mode) {
            case THEME_LIGHT:
                AppCompatDelegate.setDefaultNightMode(AppCompatDelegate.MODE_NIGHT_NO);
                break;
            case THEME_DARK:
                AppCompatDelegate.setDefaultNightMode(AppCompatDelegate.MODE_NIGHT_YES);
                break;
            case THEME_SYSTEM:
            default:
                AppCompatDelegate.setDefaultNightMode(AppCompatDelegate.MODE_NIGHT_FOLLOW_SYSTEM);
                break;
        }
    }
}
