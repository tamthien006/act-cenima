package vchung.ph59842.app_datve.data;

import android.content.Context;
import android.content.SharedPreferences;

import org.json.JSONObject;

import vchung.ph59842.app_datve.UserSession;

public class MembershipStore {
    private static final String PREF = "membership_store";
    private static final String KEY_SNAPSHOT = "snapshot";

    public static void saveSnapshot(Context ctx, String json) {
        try {
            if (json == null) return;
            new JSONObject(json); // validate
            SharedPreferences sp = ctx.getSharedPreferences(PREF, Context.MODE_PRIVATE);
            // Save per-user to avoid cross-user leakage
            String uid = new UserSession(ctx).getUserId();
            String key = uid != null && !uid.isEmpty() ? (KEY_SNAPSHOT + "_" + uid) : KEY_SNAPSHOT;
            sp.edit().putString(key, json).apply();
        } catch (Exception ignore) {}
    }

    public static String getSnapshot(Context ctx) {
        SharedPreferences sp = ctx.getSharedPreferences(PREF, Context.MODE_PRIVATE);
        // Read per-user snapshot first, fallback legacy key for backward-compat
        String uid = new UserSession(ctx).getUserId();
        if (uid != null && !uid.isEmpty()) {
            String perUser = sp.getString(KEY_SNAPSHOT + "_" + uid, null);
            if (perUser != null) return perUser;
        }
        return sp.getString(KEY_SNAPSHOT, null);
    }
}
