import downloadData from "./helpers/downloadData.js";
import unpack from "./helpers/unpack.js";

// ------------------------
// Volume fichier audio
// ------------------------

const audio = document.getElementById("audio");
audio.volume = 0.35;

// ------------------------
// PLOT 1 : PIE CHART - Genre
// ------------------------

function drawPieChart(rows) {

  // Conte le nombre de titre par genre
  const genreCounts = {};

  rows.forEach(row => {
    const genre = row.genre;
    if (genre) {
      genreCounts[genre] = (genreCounts[genre] || 0) + 1;
    }
  });

  // Regarde si le genre est en dessous de 1%, auquel cas le genre compte pour "Autres"
  const total = Object.values(genreCounts).reduce((a, b) => a + b, 0);

  const mainGenres = {};
  let othersCount = 0;

  Object.entries(genreCounts).forEach(([genre, count]) => {
    const percentage = (count / total) * 100;
    if (percentage >= 1) {
      mainGenres[genre] = count;
    } else {
      othersCount += count;
    }
  });

  mainGenres["Autres"] = othersCount;

  // Graphique
  const data = [{
    type: "pie",
    labels: Object.keys(mainGenres),
    values: Object.values(mainGenres),
    textinfo: "label+percent",
    textposition: "outside",
    automargin: true
  }];

  // Style du graphique
  const layout = {
    font: {
      family: "Montserrat, sans-serif",
      color: "#ffffff",
      size: 14
    },
    width: 750,
    height: 750,
    showlegend: false,
    paper_bgcolor: 'rgba(0,0,0,0)'
  };

  Plotly.newPlot("plot1", data, layout);
}

// ------------------------
// PLOT 2 : BAR CHART - Caracteristiques
// ------------------------

// Capture l'élément de selection
const selectElement = document.getElementById("selection");

function drawBarChart(rows, metric) {
  // Dans le genre pop
  const popRows = rows.filter(row => row.genre === "Pop");

  // Tranche par 10 de pourcentage
  const bins = Array(10).fill(0);
  const labels = Array.from({ length: 10 }, (_, i) => `${i * 10}–${(i + 1) * 10}`);

  // Regarde toute les lignes
  popRows.forEach(row => {
    const value = Number(row[metric]);
    const streams = Number(row.streams);
    if (isNaN(value) || isNaN(streams)) return;

    const index = Math.min(Math.floor(value / 10), 9);
    bins[index] += streams;
  });

  // Sous-titre du graphique qui varie en fonction de la caractéristique actuel
  const metricLabels = {
    "danceability_%": "Dansabilité (%)</br></br> ← Piste peu dansante / Piste dansante →",
    "energy_%": "Énergie (%)</br></br> ← Piste peu énergique / Piste énergique →",
    "valence_%": "Positivité (%)</br></br> ← Piste paraissant négative / Piste paraissant positive →",
    "acousticness_%": "Acousticité (%)</br></br> ← Piste à contenu électronique (électro, synthétique) / Piste acoustique (Voix, instrument réel) →",
    "instrumentalness_%": "Instrumentalité (%)</br></br> ← Plus de contenu vocal / Moins de contenu vocal →",
    "liveness_%": "Présence de public live (%)</br></br> ← Peu de public en direct / Présence de public en direct →",
    "speechiness_%": "Paroles parlées (%)</br></br> ← Paroles chantées / Paroles parlées →"
  };

  // Plus jolie nomination des métrique car celle en bdd avec le _% est moche en plus de ne pas être traduite
  const metricTitres = {
    "danceability_%": "dansabilité",
    "energy_%": "énergie",
    "valence_%": "positivité",
    "acousticness_%": "acousticité",
    "instrumentalness_%": "instrumentalité",
    "liveness_%": "présence de public live",
    "speechiness_%": "paroles parlées"
  };

  // Graphique
  const data = [{
    x: labels,
    y: bins,
    type: "bar"
  }];

  // Style du graphique
  const layout = {
    font: {
      family: "Montserrat, sans-serif",
      color: "#ffffff",
      size: 14
    },
    title: {
      text: `Streams des titres Pop par tranche de 10% de ${metricTitres[metric]}`
    },
    width: 900,
    height: 700,
    paper_bgcolor: 'rgba(0,0,0,0)',
    plot_bgcolor: 'rgba(0,0,0,0)',
    xaxis: {
      title: {
        text: `${metricLabels[metric]}`
      }
    },
    yaxis: {
      title: {
        text: "Streams"
      }
    }
  };

  Plotly.newPlot("plot2", data, layout);
}

// ------------------------
// PLOT 3 : BAR CHART - Dates
// ------------------------

function drawBarChartByMonth(rows) {

  // Définie les mois en français
  const months = [
    "Janvier", "Février", "Mars", "Avril",
    "Mai", "Juin", "Juillet", "Août",
    "Septembre", "Octobre", "Novembre", "Décembre"
  ];

  // Initialise le cumul des streams
  const monthlyStreams = Array(12).fill(0);

  rows
    .filter(row => row.genre === "Pop")
    .forEach(row => {

      const month = Number(row.released_month);
      const day = Number(row.released_day);
      const streams = Number(row.streams);

      if (isNaN(month) || isNaN(day) || isNaN(streams)) return;

      // Je ne prend pas en compte les titres sortie le 1er janvier car c'est la date par défaut si l'info est manquante en bdd
      if (month === 1 && day === 1) return;

      if (month >= 1 && month <= 12) {
        monthlyStreams[month - 1] += streams;
      }
    });

  // Graphique
  const data = [{
    x: months,
    y: monthlyStreams,
    type: "bar"
  }];

  // Style du graphique
  const layout = {
    title: {
      text: "Cumul des streams Pop par mois de sortie"
    },
    width: 900,
    height: 700,
    paper_bgcolor: 'rgba(0,0,0,0)',
    plot_bgcolor: 'rgba(0,0,0,0)',
    font: {
      family: "Montserrat, sans-serif",
      color: "#ffffff",
      size: 14
    },
    xaxis: {
      title: { text: "Mois de sortie" },
      tickangle: -30
    },
    yaxis: {
      title: { text: "Cumul des streams" }
    }
  };

  Plotly.newPlot("plot3", data, layout);
}

// ------------------------
// PLOT 4 : BAR CHART - Nombre d'artistes
// ------------------------

function drawBarChartByBPM(rows) {

  // Filtre uniquement les titres Pop
  const popRows = rows.filter(row => row.genre === "Pop");

  // Compte le nombre de streams
  const bpmBuckets = {};

  popRows.forEach(row => {
    const bpm = Number(row.bpm);
    const streams = Number(row.streams);

    if (isNaN(bpm) || isNaN(streams)) return;

    // Tranche de 10 BPM
    const bucketStart = Math.floor(bpm / 10) * 10;
    const bucketLabel = `${bucketStart}–${bucketStart + 10}`;

    if (!bpmBuckets[bucketLabel]) {
      bpmBuckets[bucketLabel] = {
        totalStreams: 0,
        count: 0
      };
    }

    bpmBuckets[bucketLabel].totalStreams += streams;
    bpmBuckets[bucketLabel].count += 1;
  });

  // Calcul les moyennes
  const labels = Object.keys(bpmBuckets).sort((a, b) => {
    return parseInt(a) - parseInt(b);
  });

  const averages = labels.map(label => {
    const bucket = bpmBuckets[label];
    return bucket.totalStreams / bucket.count;
  });

  // Graphique
  const data = [{
    x: labels,
    y: averages,
    type: "bar",
    marker: {
      color: "#020088"
    }
  }];

  // Style du graphique
  const layout = {
    title: {
      text: "Streams moyens des titres Pop par BPM"
    },
    xaxis: {
      title: "Tempo (BPM)"
    },
    yaxis: {
      title: "Streams moyens"
    },
    font: {
      family: "Montserrat, sans-serif",
      color: "#ffffff"
    },
    width: 900,
    height: 700,
    paper_bgcolor: "rgba(0,0,0,0)",
    plot_bgcolor: "rgba(0,0,0,0)"
  };

  Plotly.newPlot("plot4", data, layout);
}

// ------------------------
// MAIN
// ------------------------

async function main() {
  const rows = await downloadData(
    "./data/most_streamed_spotify_2023_with_genres.csv"
  );

  // Plot 1
  drawPieChart(rows);

  // Plot 2
  drawBarChart(rows, selectElement.value);

  selectElement.addEventListener("change", e => {
    drawBarChart(rows, e.target.value);
  });

  // Plot 3
  drawBarChartByMonth(rows);

  // Plot 4
  drawBarChartByBPM(rows);
}

main();