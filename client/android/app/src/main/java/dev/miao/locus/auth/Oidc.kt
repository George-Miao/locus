package dev.miao.locus

import android.content.Context
import android.net.Uri
import android.util.Base64
import java.io.IOException
import java.net.URI
import javax.net.ssl.HttpsURLConnection
import kotlin.coroutines.resume
import kotlin.coroutines.resumeWithException
import kotlinx.coroutines.suspendCancellableCoroutine
import net.openid.appauth.AppAuthConfiguration
import net.openid.appauth.AuthorizationRequest
import net.openid.appauth.AuthorizationResponse
import net.openid.appauth.AuthorizationService
import net.openid.appauth.AuthorizationServiceConfiguration
import net.openid.appauth.AuthorizationServiceDiscovery
import net.openid.appauth.GrantTypeValues
import net.openid.appauth.ResponseTypeValues
import net.openid.appauth.TokenRequest
import net.openid.appauth.TokenResponse
import org.json.JSONObject

internal object Oidc {
    private val settings =
        AppAuthConfiguration.Builder().setConnectionBuilder { open(it.toString()) }.build()

    fun service(context: Context) = AuthorizationService(context, settings)

    fun authorize(server: String): AuthorizationRequest {
        require(https(server).rawQuery == null)
        val config = get("$server/config")
        val issuer = config.text("issuer")
        require(https(issuer).rawQuery == null)
        val document = get("${issuer.trimEnd('/')}/.well-known/openid-configuration")
        require(document.text("issuer") == issuer)
        https(document.text("authorization_endpoint"))
        https(document.text("token_endpoint"))
        val provider = AuthorizationServiceConfiguration(AuthorizationServiceDiscovery(document))
        // AppAuth generates a fresh nonce, state and PKCE verifier for each request.
        return AuthorizationRequest.Builder(
                provider,
                config.text("client_id"),
                ResponseTypeValues.CODE,
                Uri.parse("dev.miao.locus:/oauth2redirect"),
            )
            .setScope("openid offline_access")
            .setPrompt("login consent")
            .setAdditionalParameters(mapOf("audience" to config.text("audience")))
            .build()
            .also { check(it.codeVerifierChallengeMethod == "S256") }
    }

    suspend fun exchange(context: Context, response: AuthorizationResponse): Session {
        val request = response.request
        val issuer = requireNotNull(request.configuration.discoveryDoc).issuer
        response.additionalParameters["iss"]?.let { require(it == issuer) }
        val tokens = send(context, response.createTokenExchangeRequest())
        // AppAuth checks the ID token, including its nonce. Only /me selects an account.
        require(!tokens.idToken.isNullOrBlank())
        return Session.from(tokens, null)
    }

    suspend fun refresh(context: Context, previous: Session): Session {
        val request =
            TokenRequest.Builder(previous.provider, previous.clientId)
                .setGrantType(GrantTypeValues.REFRESH_TOKEN)
                .setRefreshToken(requireNotNull(previous.refresh))
                .build()
        return Session.from(send(context, request), previous.refresh)
    }

    private suspend fun send(context: Context, request: TokenRequest): TokenResponse {
        val service = service(context)
        try {
            return suspendCancellableCoroutine { continuation ->
                service.performTokenRequest(request) { tokens, failure ->
                    if (tokens != null) continuation.resume(tokens)
                    else continuation.resumeWithException(requireNotNull(failure))
                }
            }
        } finally {
            service.dispose()
        }
    }

    fun subject(server: String, session: Session): String {
        val me = get("$server/me", session.access)
        if (me.text("issuer") != session.issuer)
            throw SecurityException("Unexpected account issuer")
        return me.text("subject")
    }

    private fun https(url: String): URI =
        URI(url).also {
            require(it.scheme == "https" && !it.host.isNullOrBlank())
            require(it.rawUserInfo == null && it.rawFragment == null)
        }

    private fun open(url: String): HttpsURLConnection =
        (https(url).toURL().openConnection() as HttpsURLConnection).apply {
            instanceFollowRedirects = false
            useCaches = false
            connectTimeout = 15_000
            readTimeout = 20_000
            setRequestProperty("Accept", "application/json")
        }

    private fun get(url: String, token: String? = null): JSONObject {
        val connection = open(url)
        try {
            if (token != null) connection.setRequestProperty("Authorization", "Bearer $token")
            val status = connection.responseCode
            if (status == 401 && token != null)
                throw SecurityException("The access token was rejected")
            if (status != 200) throw IOException("HTTP $status")
            // Discovery is passed to another activity in an Intent; keep it well below Binder's
            // limit.
            return connection.inputStream.bufferedReader().use { input ->
                val text = StringBuilder()
                val buffer = CharArray(4096)
                while (true) {
                    val count = input.read(buffer)
                    if (count < 0) break
                    require(text.length + count <= 128 * 1024)
                    text.append(buffer, 0, count)
                }
                JSONObject(text.toString())
            }
        } finally {
            connection.disconnect()
        }
    }
}

/** Persist only what is needed for the next request, never the code, verifier or ID token. */
internal class Session
private constructor(
    val provider: AuthorizationServiceConfiguration,
    val clientId: String,
    val access: String,
    val expires: Long,
    val refresh: String?,
    val verified: Boolean,
) {
    val issuer: String
        get() = requireNotNull(provider.discoveryDoc).issuer

    fun encode(verified: Boolean): String =
        JSONObject()
            .put("provider", provider.toJson())
            .put("client_id", clientId)
            .put("access", access)
            .put("expires", expires)
            .put("refresh", refresh)
            .put("verified", verified)
            .toString()

    companion object {
        fun decode(encoded: String): Session {
            val json = JSONObject(encoded)
            return Session(
                AuthorizationServiceConfiguration.fromJson(json.getJSONObject("provider")),
                json.text("client_id"),
                json.text("access"),
                json.getLong("expires"),
                json.opt("refresh") as? String,
                json.getBoolean("verified"),
            )
        }

        fun from(tokens: TokenResponse, previousRefresh: String?): Session {
            require(tokens.tokenType.equals("Bearer", ignoreCase = true))
            val access = requireNotNull(tokens.accessToken).also { require(it.isNotBlank()) }
            return Session(
                tokens.request.configuration,
                tokens.request.clientId,
                access,
                tokens.accessTokenExpirationTime ?: expiryHint(access),
                tokens.refreshToken ?: previousRefresh,
                verified = false,
            )
        }

        // Some providers omit expires_in. The JWT is only a scheduling hint, never an identity.
        private fun expiryHint(access: String): Long {
            val payload = access.substringAfter('.').substringBefore('.')
            val json = JSONObject(Base64.decode(payload, Base64.URL_SAFE).decodeToString())
            return Math.multiplyExact(json.getLong("exp"), 1000L)
        }
    }
}

private fun JSONObject.text(key: String): String =
    requireNotNull(get(key) as? String).also { require(it.isNotBlank()) }
