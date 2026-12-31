package dev.miao.locus

import android.content.Context
import java.util.UUID
import org.json.JSONObject

data class Identity(val server: String, val issuer: String, val subject: String) {
    fun json() = JSONObject().put("server", server).put("issuer", issuer).put("subject", subject)

    override fun toString() = "$subject @ $server"

    companion object {
        fun read(json: JSONObject) =
            Identity(json.getString("server"), json.getString("issuer"), json.getString("subject"))
    }
}

object Profiles {
    private fun prefs(context: Context) =
        context.getSharedPreferences("profiles", Context.MODE_PRIVATE)

    fun current(context: Context) = prefs(context).getString("current", "local")!!

    fun identity(context: Context, profile: String) =
        prefs(context).getString("id:$profile", null)?.let { Identity.read(JSONObject(it)) }

    fun list(context: Context) =
        prefs(context)
            .all
            .keys
            .filter { it.startsWith("id:") }
            .map { it.substringAfter(':') }
            .plus(current(context))
            .distinct()

    @Synchronized
    fun connect(context: Context, server: String, issuer: String, subject: String): String {
        val account = Identity(server, issuer, subject)
        val old = current(context)
        val profile =
            list(context).find { identity(context, it) == account }
                ?: if (identity(context, old) == null) old else UUID.randomUUID().toString()
        if (old != profile) Recorder.stop(context)
        check(
            prefs(context)
                .edit()
                .putString("id:$profile", account.json().toString())
                .putString("current", profile)
                .commit()
        )
        return profile
    }

    @Synchronized
    internal fun remove(context: Context, profile: String) {
        require(identity(context, profile) != null && !Login.signedIn(context, profile))
        require(current(context) == profile && !Recorder.running(context))
        val next = (list(context) - profile).firstOrNull() ?: UUID.randomUUID().toString()
        Sync.forget(context, profile)
        check(prefs(context).edit().remove("id:$profile").putString("current", next).commit())
    }

    @Synchronized
    fun switch(context: Context, profile: String) {
        require(profile in list(context))
        if (current(context) == profile) return
        Recorder.stop(context)
        check(prefs(context).edit().putString("current", profile).commit())
    }
}
