package dev.miao.locus

import android.app.Activity
import android.content.Context
import android.content.Intent
import androidx.annotation.WorkerThread
import java.util.concurrent.ConcurrentHashMap
import kotlinx.coroutines.currentCoroutineContext
import kotlinx.coroutines.ensureActive
import kotlinx.coroutines.runBlocking
import net.openid.appauth.AuthorizationException
import net.openid.appauth.AuthorizationResponse
import org.json.JSONArray

object Login {
    const val REQUEST = 0x4c43
    internal const val SERVER = "dev.miao.locus.server"

    private val accounts = ConcurrentHashMap<String, Credentials>()

    private fun credentials(context: Context, profile: String) =
        accounts.computeIfAbsent(profile) { Credentials(context, it) }

    private fun binding(server: String, issuer: String, subject: String) =
        JSONArray().put(server).put(issuer).put(subject).toString().toByteArray()

    fun start(activity: Activity, server: String) {
        val intent =
            Intent(activity, LoginActivity::class.java).putExtra(SERVER, server.trim().trimEnd('/'))
        activity.startActivityForResult(intent, REQUEST)
    }

    internal suspend fun complete(
        context: Context,
        server: String,
        response: AuthorizationResponse,
    ) {
        val session = Oidc.exchange(context, response)
        val subject = Oidc.subject(server, session)
        currentCoroutineContext().ensureActive()
        val profile = Profiles.connect(context, server, session.issuer, subject)
        val store = credentials(context, profile)
        synchronized(store) {
            store.write(binding(server, session.issuer, subject), session.encode(verified = true))
        }
    }

    fun signedIn(context: Context, profile: String): Boolean =
        credentials(context, profile).present()

    @WorkerThread
    fun signOut(context: Context, profile: String) {
        val store = credentials(context, profile)
        synchronized(store) { store.clear() }
    }

    @WorkerThread
    fun token(context: Context, profile: String): String {
        val identity = Profiles.identity(context, profile) ?: error("Profile is not linked")
        val binding = binding(identity.server, identity.issuer, identity.subject)
        val store = credentials(context, profile)
        // Keep a concurrent sync and map request from redeeming the same refresh token twice.
        return synchronized(store) {
            var session = Session.decode(store.read(binding))
            val now = System.currentTimeMillis()
            if (session.refresh != null && session.expires <= now + 30_000) {
                session =
                    try {
                        runBlocking { Oidc.refresh(context.applicationContext, session) }
                    } catch (failure: AuthorizationException) {
                        if (failure.error == "invalid_grant") store.clear()
                        throw failure
                    }
                // Rotation can invalidate the old token even if /me is temporarily unreachable.
                store.write(binding, session.encode(verified = false))
            } else if (session.expires <= now) {
                store.clear()
                error("Sign in again")
            }
            if (!session.verified) {
                val subject =
                    try {
                        Oidc.subject(identity.server, session)
                    } catch (failure: SecurityException) {
                        store.clear()
                        throw failure
                    }
                if (session.issuer != identity.issuer || subject != identity.subject) {
                    store.clear()
                    throw SecurityException("The refreshed account changed. Sign in again.")
                }
                store.write(binding, session.encode(verified = true))
            }
            session.access
        }
    }
}
