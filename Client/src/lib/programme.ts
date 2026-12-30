import { useEffect, useState } from "react";

// The seven editions run Sunday through Saturday on Indian Standard Time.
const programme = [
  {
    day: "Sunday", lead: "Inside", name: "Studio Ghibli", tint: "#26584c",
    note: "A bathhouse, a walking castle and a very large neighbour. Start with the ordinary door and see where it leads.",
    still: "/mSDsSDwaP3E7dEfUPWy4J0djt4O.jpg",
    picks: [
      { id: 129, title: "Spirited Away", poster_path: "/jUo8cNmU400WtZiJss45HNXlQ2e.jpg", release_date: "2001-07-20" },
      { id: 4935, title: "Howl's Moving Castle", poster_path: "/13kOl2v0nD2OLbVSHnHk8GUFEhO.jpg", release_date: "2004-09-09" },
      { id: 8392, title: "My Neighbor Totoro", poster_path: "/rtGDOeG9LzoerkDGZF9dnVeLppL.jpg", release_date: "1988-04-16" },
    ],
    pairLead: "Back to", pair: "Hill Valley",
    films: [
      { id: 105, title: "Back to the Future", image: "/qskzmLTbarKnXDbo2HRj4NJ3vcW.jpg" },
      { id: 165, title: "Back to the Future Part II", image: "/w6tPctxWAsHoQXeKxxNOT6lYKpx.jpg" },
    ],
  },
  {
    day: "Monday", lead: "The ones", name: "we remember", tint: "#89445a",
    note: "Three almost-love stories about what survives a goodbye, from a Tokyo hotel bar to a New York sidewalk.",
    still: "/95qi5TJMIBI5VzWHia88Pbrye7Z.jpg",
    picks: [
      { id: 38, title: "Eternal Sunshine of the Spotless Mind", poster_path: "/5MwkWH9tYHv3mV9OdYTMR5qreIz.jpg", release_date: "2004-03-19" },
      { id: 666277, title: "Past Lives", poster_path: "/k3waqVXSnvCZWfJYNtdamTgTtTA.jpg", release_date: "2023-06-02" },
      { id: 153, title: "Lost in Translation", poster_path: "/3jCLmYDIIiSMPujbwygNpqdpM8N.jpg", release_date: "2003-09-18" },
    ],
    pairLead: "The cost of", pair: "perfection",
    films: [
      { id: 244786, title: "Whiplash", image: "/fRGxZuo7jJUWQsVg9PREb98Aclp.jpg" },
      { id: 44214, title: "Black Swan", image: "/eDLp4uFdqP1gpy9oMrutwH6Q64I.jpg" },
    ],
  },
  {
    day: "Tuesday", lead: "Cities", name: "after dark", tint: "#344586",
    note: "Two versions of Los Angeles and one Hong Kong. Follow the people still awake when the streets empty out.",
    still: "/iymDDg4upZWgpbSeiE1JCjsSPBs.jpg",
    picks: [
      { id: 64690, title: "Drive", poster_path: "/602vevIURmpDfzbnv5Ubi6wIkQm.jpg", release_date: "2011-09-15" },
      { id: 152601, title: "Her", poster_path: "/eCOtqtfvn7mxGl6nfmq4b1exJRc.jpg", release_date: "2013-12-18" },
      { id: 11104, title: "Chungking Express", poster_path: "/43I9DcNoCzpyzK8JCkJYpHqHqGG.jpg", release_date: "1994-07-14" },
    ],
    pairLead: "Following", pair: "a cold trail",
    films: [
      { id: 1949, title: "Zodiac", image: "/3zCPI4JFc54xvLaJ71oI2KoP3az.jpg" },
      { id: 146233, title: "Prisoners", image: "/3RFmTz5h2UuFWEV4oH00XICBR9y.jpg" },
    ],
  },
  {
    day: "Wednesday", lead: "Worlds of", name: "Denis Villeneuve", tint: "#764126",
    note: "From the mist of Montana to the dunes of Arrakis, three films that make us feel small.",
    still: "/8MUZz7oPXQftFTslZpRP3CVMOoq.jpg",
    picks: [
      { id: 329865, title: "Arrival", poster_path: "/pEzNVQfdzYDzVK0XqxERIw2x2se.jpg", release_date: "2016-11-10" },
      { id: 335984, title: "Blade Runner 2049", poster_path: "/gajva2L0rPYkEWjzgFlBXCAVBE5.jpg", release_date: "2017-10-04" },
      { id: 438631, title: "Dune", poster_path: "/v1tRXZ4JtD2Iv6fjkPvT4GiwslV.jpg", release_date: "2021-09-15" },
    ],
    pairLead: "Two ways to", pair: "lose time",
    films: [
      { id: 27205, title: "Inception", image: "/8ZTVqvKDQ8emSGUEMjsS4yHAwrp.jpg" },
      { id: 157336, title: "Interstellar", image: "/8sNiAPPYU14PUepFNeSNGUTiHW.jpg" },
    ],
  },
  {
    day: "Thursday", lead: "Learning", name: "your own way", tint: "#9a5c29",
    note: "A restless student, a young artist and two wrestlers question who gets to decide what success looks like.",
    still: "/u7kuUaySqXBVAtqEl9vkTkAzHV9.jpg",
    picks: [
      { id: 20453, title: "3 Idiots", poster_path: "/66A9MqXOyVFCssoloscw79z8Tew.jpg", release_date: "2009-12-23" },
      { id: 7508, title: "Like Stars on Earth", poster_path: "/puHRt6Raovm5ujGCdwLWvRv4NHU.jpg", release_date: "2007-12-20" },
      { id: 360814, title: "Dangal", poster_path: "/cJRPOLEexI7qp2DKtFfCh7YaaUG.jpg", release_date: "2016-12-21" },
    ],
    pairLead: "Love and", pair: "Indian weddings",
    films: [
      { id: 11807, title: "Jab We Met", image: "/WJtnxUbB5kOqD0AfS4viDuHxbC.jpg" },
      { id: 480, title: "Monsoon Wedding", image: "/bEkGHeIZYtULSgEvyjIbGHnMqgf.jpg" },
    ],
  },
  {
    day: "Friday", lead: "The art of", name: "misdirection", tint: "#633781",
    note: "A casino heist and two magic acts. Keep an eye on whoever seems to be doing the least.",
    still: "/ncoqdHs1poUaBqyKic9YI8ai7MP.jpg",
    picks: [
      { id: 161, title: "Ocean's Eleven", poster_path: "/hQQCdZrsHtZyR6NbKH2YyCqd2fR.jpg", release_date: "2001-12-07" },
      { id: 75656, title: "Now You See Me", poster_path: "/tWsNYbrqy1p1w6K9zRk0mSchztT.jpg", release_date: "2013-05-29" },
      { id: 1124, title: "The Prestige", poster_path: "/Ag2B2KHKQPukjH7WutmgnnSNurZ.jpg", release_date: "2006-10-19" },
    ],
    pairLead: "No time to", pair: "catch your breath",
    films: [
      { id: 76341, title: "Mad Max: Fury Road", image: "/uT895WNwm0aIJRtGizcQhrejWUo.jpg" },
      { id: 94329, title: "The Raid", image: "/3wf5wV222vqTmz10y1vbrPgrGDf.jpg" },
    ],
  },
  {
    day: "Saturday", lead: "The great", name: "escape", tint: "#9c554c",
    note: "Run away with two scouts, a hotel concierge and a daydreaming photo editor. Each has a very different plan.",
    still: "/nv0WuVVLR3D5FYiJCJUQue7qjd3.jpg",
    picks: [
      { id: 83666, title: "Moonrise Kingdom", poster_path: "/y4SXcbNl6CEF2t36icuzuBioj7K.jpg", release_date: "2012-05-16" },
      { id: 120467, title: "The Grand Budapest Hotel", poster_path: "/eWdyYQreja6JGCzqHWXpWHDrrPo.jpg", release_date: "2014-02-08" },
      { id: 116745, title: "The Secret Life of Walter Mitty", poster_path: "/iAo1hlzsPV9XpYcLQp6Ud065tGO.jpg", release_date: "2013-12-18" },
    ],
    pairLead: "Close encounters", pair: "with giants",
    films: [
      { id: 329, title: "Jurassic Park", image: "/yDouuYvRwt1Z8oAyi2ZplngPDrZ.jpg" },
      { id: 10191, title: "How to Train Your Dragon", image: "/59vDC1BuEQvti24OMr0ZvtAK6R1.jpg" },
    ],
  },
];

export function dailyProgramme(now = Date.now()) {
  const ist = new Date(now + 330 * 60_000);
  const weekday = ist.getUTCDay();
  const edition = programme[weekday]!;
  const start = ist.getTime();
  const untilMidnight = ist.setUTCHours(24, 0, 0, 0) - start;
  const dayIndex = Math.floor(start / 86_400_000);
  // Offset Movies from Home and alternate the two films each week.
  const artwork = programme[(weekday + 3) % 7]!.films[dayIndex % 2]!;
  return { edition, untilMidnight, dayIndex, artwork };
}

export function useDailyProgramme() {
  const [current, setProgramme] = useState(() => dailyProgramme());
  useEffect(() => {
    const refresh = () => setProgramme(dailyProgramme());
    const timer = window.setTimeout(refresh, current.untilMidnight);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [current]);
  return current;
}
