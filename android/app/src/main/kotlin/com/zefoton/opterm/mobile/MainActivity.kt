package com.zefoton.opterm.mobile

import android.content.Intent
import androidx.core.content.ContextCompat
import io.flutter.embedding.android.FlutterActivity
import io.flutter.embedding.engine.FlutterEngine
import io.flutter.plugin.common.MethodChannel

class MainActivity : FlutterActivity() {
    companion object {
        private const val FG_CHANNEL = "com.zefoton.opterm.mobile/foreground_session"
    }

    override fun configureFlutterEngine(flutterEngine: FlutterEngine) {
        super.configureFlutterEngine(flutterEngine)

        MethodChannel(flutterEngine.dartExecutor.binaryMessenger, FG_CHANNEL)
            .setMethodCallHandler { call, result ->
                when (call.method) {
                    "updateSessions" -> {
                        val count = call.argument<Int>("count") ?: 0
                        try {
                            val svcIntent = Intent(this, SshKeepAliveService::class.java)
                            if (count > 0) {
                                svcIntent.putExtra(SshKeepAliveService.EXTRA_COUNT, count)
                                ContextCompat.startForegroundService(this, svcIntent)
                            } else {
                                stopService(svcIntent)
                            }
                            result.success(true)
                        } catch (e: Exception) {
                            result.success(false)
                        }
                    }
                    else -> result.notImplemented()
                }
            }
    }
}
