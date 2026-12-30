package com.studentreward.student;

import android.app.Activity;
import android.content.Context;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.os.Build;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;

import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "SystemChrome")
public class SystemChromePlugin extends Plugin {
    private static final String PREFERENCES = "system_chrome";
    private static final String KEY_IS_LIGHT = "is_light";
    private static final String KEY_STATUS_BAR_COLOR = "status_bar_color";
    private static final String KEY_NAV_BAR_COLOR = "navigation_bar_color";

    private static final String DEFAULT_DARK_STATUS_COLOR = "#0B0E14";
    private static final String DEFAULT_DARK_NAV_COLOR = "#121722";

    @PluginMethod
    public void applyTheme(PluginCall call) {
        Boolean isLight = call.getBoolean("isLight", false);
        String statusBarColor = call.getString("statusBarColor", DEFAULT_DARK_STATUS_COLOR);
        String navigationBarColor = call.getString("navigationBarColor", DEFAULT_DARK_NAV_COLOR);

        int parsedStatusColor;
        int parsedNavColor;
        try {
            parsedStatusColor = Color.parseColor(statusBarColor);
            parsedNavColor = Color.parseColor(navigationBarColor);
        } catch (IllegalArgumentException exception) {
            call.reject("Invalid system bar color format", exception);
            return;
        }

        Activity activity = getActivity();
        if (activity == null) {
            call.reject("Activity unavailable");
            return;
        }

        persist(activity, Boolean.TRUE.equals(isLight), statusBarColor, navigationBarColor);

        activity.runOnUiThread(() -> {
            apply(activity, Boolean.TRUE.equals(isLight), parsedStatusColor, parsedNavColor);
            call.resolve();
        });
    }

    static void applyPersistedTheme(Activity activity) {
        if (activity == null) {
            return;
        }

        SharedPreferences prefs = activity.getSharedPreferences(PREFERENCES, Context.MODE_PRIVATE);
        boolean isLight = prefs.getBoolean(KEY_IS_LIGHT, false);
        String statusHex = prefs.getString(KEY_STATUS_BAR_COLOR, DEFAULT_DARK_STATUS_COLOR);
        String navHex = prefs.getString(KEY_NAV_BAR_COLOR, DEFAULT_DARK_NAV_COLOR);

        int statusColor;
        int navColor;
        try {
            statusColor = Color.parseColor(statusHex);
            navColor = Color.parseColor(navHex);
        } catch (IllegalArgumentException exception) {
            statusColor = Color.parseColor(DEFAULT_DARK_STATUS_COLOR);
            navColor = Color.parseColor(DEFAULT_DARK_NAV_COLOR);
        }

        apply(activity, isLight, statusColor, navColor);
    }

    private static void persist(Context context, boolean isLight, String statusBarColor, String navigationBarColor) {
        context
            .getSharedPreferences(PREFERENCES, Context.MODE_PRIVATE)
            .edit()
            .putBoolean(KEY_IS_LIGHT, isLight)
            .putString(KEY_STATUS_BAR_COLOR, statusBarColor)
            .putString(KEY_NAV_BAR_COLOR, navigationBarColor)
            .apply();
    }

    private static void apply(Activity activity, boolean isLight, int statusColor, int navColor) {
        Window window = activity.getWindow();
        if (window == null) {
            return;
        }

        View decorView = window.getDecorView();
        decorView.setBackgroundColor(statusColor);

        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.VANILLA_ICE_CREAM) {
            applyLegacyBarColors(window, statusColor, navColor);
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            window.setStatusBarContrastEnforced(false);
            window.setNavigationBarContrastEnforced(false);
        }

        WindowInsetsControllerCompat controller = WindowCompat.getInsetsController(window, decorView);
        controller.setAppearanceLightStatusBars(isLight);
        controller.setAppearanceLightNavigationBars(isLight);
    }

    @SuppressWarnings("deprecation")
    private static void applyLegacyBarColors(Window window, int statusColor, int navColor) {
        window.clearFlags(
            WindowManager.LayoutParams.FLAG_TRANSLUCENT_STATUS
                | WindowManager.LayoutParams.FLAG_TRANSLUCENT_NAVIGATION
        );
        window.addFlags(WindowManager.LayoutParams.FLAG_DRAWS_SYSTEM_BAR_BACKGROUNDS);
        window.setStatusBarColor(statusColor);
        window.setNavigationBarColor(navColor);
    }
}
