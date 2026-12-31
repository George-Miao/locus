package dev.miao.locus

import android.text.format.DateFormat
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId
import java.time.ZoneOffset

// Material calendars store day labels as UTC midnight, not an instant in the user's zone.
private fun calendarDay(millis: Long): LocalDate =
    Instant.ofEpochMilli(millis).atZone(ZoneOffset.UTC).toLocalDate()

@OptIn(ExperimentalMaterial3Api::class)
@Composable
internal fun HistoryDates(dismiss: () -> Unit, select: (Period) -> Unit) {
    val zone = remember { ZoneId.systemDefault() }
    val dates = rememberDateRangePickerState()
    var choosingTimes by remember { mutableStateOf(false) }
    if (!choosingTimes) {
        DatePickerDialog(
            onDismissRequest = dismiss,
            dismissButton = { TextButton(onClick = dismiss) { Text("Cancel") } },
            confirmButton = {
                TextButton(
                    enabled = dates.selectedStartDateMillis != null,
                    onClick = { choosingTimes = true },
                ) {
                    Text(if (dates.selectedEndDateMillis == null) "Single day" else "Next")
                }
            },
        ) {
            DateRangePicker(state = dates, modifier = Modifier.weight(1f))
        }
        return
    }
    val first = calendarDay(requireNotNull(dates.selectedStartDateMillis))
    val last = dates.selectedEndDateMillis?.let(::calendarDay) ?: first
    var precise by remember { mutableStateOf(false) }
    if (!precise) {
        AlertDialog(
            onDismissRequest = dismiss,
            title = { Text(if (first == last) "$first" else "$first to $last") },
            text = {
                TextButton(onClick = { precise = true }) { Text("Choose start and end times") }
            },
            dismissButton = { TextButton(onClick = dismiss) { Text("Cancel") } },
            confirmButton = {
                TextButton(
                    onClick = {
                        select(
                            Period(
                                first.atStartOfDay(zone).toInstant().toEpochMilli(),
                                last.plusDays(1).atStartOfDay(zone).toInstant().toEpochMilli(),
                            )
                        )
                    }
                ) {
                    Text("Entire days")
                }
            },
        )
        return
    }
    val is24Hour = DateFormat.is24HourFormat(LocalContext.current)
    val start = rememberTimePickerState(0, 0, is24Hour)
    val end = rememberTimePickerState(23, 59, is24Hour)
    val from = first.atTime(start.hour, start.minute).atZone(zone).toInstant().toEpochMilli()
    val through = last.atTime(end.hour, end.minute).atZone(zone).toInstant().toEpochMilli()
    AlertDialog(
        onDismissRequest = dismiss,
        title = { Text("Time range") },
        text = {
            Column(Modifier.verticalScroll(rememberScrollState())) {
                Text("First minute · $first")
                TimeInput(start)
                Text("Last minute (inclusive) · $last")
                TimeInput(end)
                if (through < from)
                    Text("End must follow start", color = MaterialTheme.colorScheme.error)
            }
        },
        dismissButton = { TextButton(onClick = dismiss) { Text("Cancel") } },
        confirmButton = {
            TextButton(
                enabled = through >= from,
                onClick = { select(Period(from, through + 60_000)) },
            ) {
                Text("Apply")
            }
        },
    )
}
