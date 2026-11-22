package com.bezn.opterm

import android.Manifest
import android.content.pm.PackageManager
import android.os.Bundle
import android.webkit.PermissionRequest
import android.webkit.WebChromeClient
import android.webkit.WebView
import androidx.activity.enableEdgeToEdge
import androidx.core.app.ActivityCompat
import androidx.core.content.ContextCompat

class MainActivity : TauriActivity() {
  private var pendingPermissionRequest: PermissionRequest? = null

  override fun onCreate(savedInstanceState: Bundle?) {
    enableEdgeToEdge()
    super.onCreate(savedInstanceState)

    // Request camera permission if not yet granted so QR scanning works seamlessly
    if (ContextCompat.checkSelfPermission(this, Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) {
      ActivityCompat.requestPermissions(this, arrayOf(Manifest.permission.CAMERA), 1001)
    }
  }

  override fun onWebViewCreate(webView: WebView) {
    super.onWebViewCreate(webView)

    // Grant WebRTC camera permission to WebView WebChromeClient
    webView.webChromeClient = object : WebChromeClient() {
      override fun onPermissionRequest(request: PermissionRequest) {
        runOnUiThread {
          var needsCamera = false
          for (res in request.resources) {
            if (res == PermissionRequest.RESOURCE_VIDEO_CAPTURE) {
              needsCamera = true
              break
            }
          }

          if (needsCamera) {
            if (ContextCompat.checkSelfPermission(this@MainActivity, Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) {
              request.grant(request.resources)
            } else {
              pendingPermissionRequest = request
              ActivityCompat.requestPermissions(this@MainActivity, arrayOf(Manifest.permission.CAMERA), 1001)
            }
          } else {
            request.grant(request.resources)
          }
        }
      }
    }
  }

  override fun onRequestPermissionsResult(requestCode: Int, permissions: Array<out String>, grantResults: IntArray) {
    super.onRequestPermissionsResult(requestCode, permissions, grantResults)
    if (requestCode == 1001) {
      if (grantResults.isNotEmpty() && grantResults[0] == PackageManager.PERMISSION_GRANTED) {
        pendingPermissionRequest?.grant(pendingPermissionRequest?.resources ?: arrayOf(PermissionRequest.RESOURCE_VIDEO_CAPTURE))
      } else {
        pendingPermissionRequest?.deny()
      }
      pendingPermissionRequest = null
    }
  }
}


