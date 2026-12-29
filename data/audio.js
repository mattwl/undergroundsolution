// Where the MP3s live. Two ways to link them, and you can mix both.
//
// 1. All in one place: set `base` to the folder URL. The site adds the file
//    name from sets.csv, e.g. base + "undergroundsolution_2022-01-08.mp3".
// 2. One at a time: add the set (first column of the sets CSV) and the full URL under `files`.
//    An entry here wins over `base`.
window.USOL_AUDIO = {
  base: "https://pub-22c4df7980bd4023a4438afeccebfefc.r2.dev/",
  files: {
    "1993-12-25-a": "https://pub-22c4df7980bd4023a4438afeccebfefc.r2.dev/Ben%20Stinga%20-%20Strictly%20Rhythm%20on%20RTR%20FM%201993%20(Side%20A)%20(perthmixtapes.tumblr.com).mp3",
    "1993-12-25-b": "https://pub-22c4df7980bd4023a4438afeccebfefc.r2.dev/Ben%20Stinga%20-%20Strictly%20Rhythm%20on%20RTR%20FM%201993%20(Side%20B)%20(perthmixtapes.tumblr.com).mp3",
    "1995-12-23-1": "https://pub-22c4df7980bd4023a4438afeccebfefc.r2.dev/Underground%20Solution,%201995-12-02.m4a",
    "2023-06-10": "https://pub-22c4df7980bd4023a4438afeccebfefc.r2.dev/undergroundsolution_2023-06-12.mp3",
    "greenwich": "https://pub-22c4df7980bd4023a4438afeccebfefc.r2.dev/RTR%20FM%20Greenwich%2096-97.m4a",
  },
};
