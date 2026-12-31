package dev.miao.locus

import android.Manifest
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.hardware.Sensor
import android.hardware.SensorManager
import android.hardware.TriggerEvent
import android.hardware.TriggerEventListener
import android.os.Build
import com.google.android.gms.common.ConnectionResult
import com.google.android.gms.common.GoogleApiAvailabilityLight
import com.google.android.gms.location.ActivityRecognition
import com.google.android.gms.location.ActivityTransition
import com.google.android.gms.location.ActivityTransitionRequest
import com.google.android.gms.location.ActivityTransitionResult
import com.google.android.gms.location.DetectedActivity

internal class Motion(private val context: Context, private val change: (Boolean) -> Unit) {
    private val sensors = context.getSystemService(SensorManager::class.java)!!
    private val significant = sensors.getDefaultSensor(Sensor.TYPE_SIGNIFICANT_MOTION)
    private var armed = false
    private val trigger =
        object : TriggerEventListener() {
            override fun onTrigger(event: TriggerEvent) {
                if (!armed) return
                armed = false
                // A significant-motion trigger is a pulse, not a persistent activity state.
                change(true)
                change(false)
            }
        }

    fun watch(stationary: Boolean) {
        if (significant == null || armed == stationary) return
        armed =
            if (stationary) sensors.requestTriggerSensor(trigger, significant)
            else {
                sensors.cancelTriggerSensor(trigger, significant)
                false
            }
    }

    private var registration: PendingIntent? = null

    fun enableRecognition() {
        if (!available(context) || !permitted(context)) return
        val transitions =
            listOf(
                    DetectedActivity.STILL,
                    DetectedActivity.WALKING,
                    DetectedActivity.RUNNING,
                    DetectedActivity.ON_BICYCLE,
                    DetectedActivity.IN_VEHICLE,
                )
                .flatMap { activity ->
                    listOf(
                            ActivityTransition.ACTIVITY_TRANSITION_ENTER,
                            ActivityTransition.ACTIVITY_TRANSITION_EXIT,
                        )
                        .map { event ->
                            ActivityTransition.Builder()
                                .setActivityType(activity)
                                .setActivityTransition(event)
                                .build()
                        }
                }
        // Play services fills in the transition events. Keep the mutable intent explicit
        // and the receiver private; a late delivery must never start the recorder.
        val intent = Intent(context, RecordingReceiver::class.java).setAction(TRANSITION)
        val flags = if (Build.VERSION.SDK_INT >= 31) PendingIntent.FLAG_MUTABLE else 0
        val pending = PendingIntent.getBroadcast(context, 0, intent, flags)
        registration = pending
        current = this
        try {
            ActivityRecognition.getClient(context)
                .requestActivityTransitionUpdates(ActivityTransitionRequest(transitions), pending)
                .addOnFailureListener { if (registration == pending) disableRecognition() }
        } catch (_: SecurityException) {
            disableRecognition()
        }
    }

    fun close() {
        watch(false)
        disableRecognition()
    }

    private fun disableRecognition() {
        val pending = registration ?: return
        registration = null
        if (current === this) current = null
        try {
            ActivityRecognition.getClient(context).removeActivityTransitionUpdates(pending)
        } catch (_: SecurityException) {
            // The user may have revoked physical activity access during recording.
        }
        pending.cancel()
    }

    companion object {
        const val TRANSITION = "dev.miao.locus.ACTIVITY_TRANSITION"
        private var current: Motion? = null

        fun available(context: Context): Boolean =
            GoogleApiAvailabilityLight.getInstance().isGooglePlayServicesAvailable(context) ==
                ConnectionResult.SUCCESS

        fun permitted(context: Context): Boolean =
            Build.VERSION.SDK_INT < 29 || context.granted(Manifest.permission.ACTIVITY_RECOGNITION)

        fun receive(intent: Intent) {
            val motion = current ?: return
            val events = ActivityTransitionResult.extractResult(intent)?.transitionEvents ?: return
            for (event in events) {
                val entering = event.transitionType == ActivityTransition.ACTIVITY_TRANSITION_ENTER
                val still = event.activityType == DetectedActivity.STILL
                motion.change(entering != still)
                if (still && !entering) motion.change(false)
            }
        }
    }
}
