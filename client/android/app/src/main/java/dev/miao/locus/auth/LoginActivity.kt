package dev.miao.locus

import android.content.ActivityNotFoundException
import android.content.Intent
import android.os.Bundle
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.activity.viewModels
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Surface
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.lifecycle.ViewModel
import androidx.lifecycle.lifecycleScope
import androidx.lifecycle.viewModelScope
import java.io.IOException
import java.net.URISyntaxException
import java.security.GeneralSecurityException
import javax.net.ssl.SSLException
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Deferred
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.async
import kotlinx.coroutines.launch
import net.openid.appauth.AuthorizationException
import net.openid.appauth.AuthorizationResponse
import net.openid.appauth.AuthorizationServiceDiscovery
import org.json.JSONException

/** Keep the one-time code exchange alive during configuration changes. */
internal class LoginFlow : ViewModel() {
    var discovery: Deferred<Intent>? = null
    var exchange: Deferred<Unit>? = null
}

class LoginActivity : ComponentActivity() {
    private val flow by viewModels<LoginFlow>()
    private val server by lazy { requireNotNull(intent.getStringExtra(Login.SERVER)) }
    private var inBrowser = false

    private val browser =
        registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { result ->
            inBrowser = false
            val data = result.data
            if (result.resultCode != RESULT_OK || data == null) {
                finish()
            } else {
                val context = applicationContext
                val base = server
                flow.exchange =
                    flow.viewModelScope.async(Dispatchers.IO) {
                        AuthorizationException.fromIntent(data)?.let { throw it }
                        val response = requireNotNull(AuthorizationResponse.fromIntent(data))
                        require(!response.authorizationCode.isNullOrBlank())
                        val redirect = requireNotNull(data.data)
                        require(redirect.fragment == null)
                        require(
                            redirect.buildUpon().clearQuery().build() ==
                                response.request.redirectUri
                        )
                        Login.complete(context, base, response)
                    }
                complete()
            }
        }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            LocusTheme {
                Surface(Modifier.fillMaxSize()) {
                    Box(contentAlignment = Alignment.Center) { CircularProgressIndicator() }
                }
            }
        }
        inBrowser = savedInstanceState?.getBoolean("inBrowser") == true
        if (flow.exchange != null) {
            complete()
        } else if (!inBrowser) {
            val context = applicationContext
            val base = server
            val discovery =
                flow.discovery
                    ?: flow.viewModelScope
                        .async(Dispatchers.IO) {
                            val request = Oidc.authorize(base)
                            val service = Oidc.service(context)
                            try {
                                service.getAuthorizationRequestIntent(request)
                            } finally {
                                service.dispose()
                            }
                        }
                        .also { flow.discovery = it }
            attempt {
                browser.launch(discovery.await())
                flow.discovery = null
                inBrowser = true
            }
        }
    }

    override fun onSaveInstanceState(outState: Bundle) {
        outState.putBoolean("inBrowser", inBrowser)
        super.onSaveInstanceState(outState)
    }

    private fun complete() = attempt {
        requireNotNull(flow.exchange).await()
        setResult(RESULT_OK)
        finish()
    }

    private fun attempt(action: suspend () -> Unit) {
        lifecycleScope.launch {
            try {
                action()
            } catch (failure: Exception) {
                // Never put provider response bodies, tokens or callback URLs in the UI.
                val message =
                    when (failure) {
                        is CancellationException -> throw failure
                        is ActivityNotFoundException -> "Install a web browser to sign in."
                        is SSLException -> "Could not verify the server's HTTPS connection."
                        is IOException -> "Could not reach the Locus server or sign-in provider."
                        is GeneralSecurityException ->
                            "Could not secure sign-in credentials on this device."
                        is AuthorizationException,
                        is SecurityException -> "Sign-in was not authorized. Try signing in again."
                        is AuthorizationServiceDiscovery.MissingArgumentException,
                        is JSONException,
                        is URISyntaxException,
                        is IllegalArgumentException ->
                            "Check the HTTPS server address and its OpenID Connect configuration."
                        else -> throw failure
                    }
                Toast.makeText(this@LoginActivity, message, Toast.LENGTH_LONG).show()
                finish()
            }
        }
    }
}
