function dateOnly(date) {
  return new Date(`${date}T00:00:00.000Z`);
}

function activitySeries(patientRows, doctorRows, days) {
  const patientCounts = new Map(patientRows.map(({ _id, count }) => [_id, count]));
  const doctorCounts = new Map(doctorRows.map(({ _id, count }) => [_id, count]));
  const dates = [...patientCounts.keys(), ...doctorCounts.keys()].sort();
  if (!dates.length) {
    return [];
  }

  const lastDate = dateOnly(dates[dates.length - 1]);
  return Array.from({ length: days }, (_, index) => {
    const date = new Date(lastDate);
    date.setUTCDate(lastDate.getUTCDate() - (days - index - 1));
    const key = date.toISOString().slice(0, 10);

    return {
      date: key,
      patients: patientCounts.get(key) || 0,
      doctors: doctorCounts.get(key) || 0,
    };
  });
}

function sumRecentActivity(rows, days) {
  return rows.slice(-days).reduce((sum, row) => sum + row.count, 0);
}

module.exports = { activitySeries, sumRecentActivity };
