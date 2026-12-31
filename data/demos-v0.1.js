/* Simply Fitness demo clips, batch 1 (Workout Programmer, 22 Dec 2026).
  * Load after the library and workout files. Adds `demo` to moves; no other change.
  * No clip has `approved` yet: the Chat & Safety Specialist adds approved: "YYYY-MM-DD" after watching it.
  * Until then the app keeps the clip hidden (howto.js). `check` is a note for the reviewer; the app ignores it.
  * start_s 0 / end_s null = play the whole clip. The reviewer can trim with start_s/end_s.
  * I checked each link's title and channel (YouTube oEmbed) or DVIDS page. I could not watch the clips. */
(function (D) {
  "use strict";
  function yt(id) { return "https://www.youtube.com/watch?v=" + id; }
  var CLIPS = {
    /* Public-domain US military clips (DVIDS, Capt. Matthew Holfinger, Marine Corps TECOM, 2017) */
    squat:        { url: "https://www.dvidshub.net/video/548443/body-weight-squat", credit: "US Marine Corps (TECOM) via DVIDS", check: "32 s. Feet hip-width; clip turns feet out a little. Our cue says shoulder-width." },
    arm_circles:  { url: "https://www.dvidshub.net/video/551356/arm-circles", credit: "US Marine Corps (TECOM) via DVIDS", check: "26 s. Clockwise only, palms up; our cue adds switching direction." },
    quad_stretch: { url: "https://www.dvidshub.net/video/699175/quad-stretch", credit: "US Marine Corps (TECOM) via DVIDS", check: "22 s. Check whether he holds a wall; our cue says hold one." },
    /* NASM, Proper Form & Technique series */
    incline_pushup: { url: yt("0JUrOH--Kdk"), credit: "NASM", check: "Check hand height: counter or chair height, not a low box." },
    knee_pushup:    { url: yt("PDr5B2jLUOw"), credit: "NASM", check: "Titled Modified Push-Up. Confirm it's on the knees." },
    bird_dog:       { url: yt("ZdAHe9_HeEw"), credit: "NASM", check: "" },
    glute_bridge:   { url: yt("Z3cY3d3BBo4"), credit: "NASM", check: "Titled Floor Bridge. Lying on the back (on_back)." },
    childs_pose:    { url: yt("_ZX_zTOBgp8"), credit: "NASM", check: "" },
    side_plank:     { url: yt("44ND4bOB-T0"), credit: "NASM", check: "Full side plank. For the harder version only, not side plank on knees." },
    leg_curl:       { url: yt("_2Kd0d-JEUM"), credit: "NASM", check: "Seated leg curl, which matches our machine." },
    seated_row:     { url: yt("0R9ZQd3aM6s"), credit: "NASM", check: "May be the cable seated row, not the machine. Fine if the pull matches our cues." },
    /* Gym chains' own channels */
    leg_press:      { url: yt("CnGWry8yekI"), credit: "Planet Fitness", check: "Check knee depth is about 90° and the knees aren't locked." },
    lat_pulldown:   { url: yt("grz-WsiBbrw"), credit: "Planet Fitness", check: "Bar to the upper chest, not behind the neck." },
    shoulder_press_machine: { url: yt("_V5TXzPyACk"), credit: "Crunch Fitness", check: "Titled Shoulder Press Tutorial. Use only if it's the machine, not dumbbells." },
    hip_abduction:  { url: yt("RHP7HhCyu1s"), credit: "StrengthLog", check: "Demonstration only, probably no talking." },
    /* Physiotherapy and health sources */
    march:          { url: yt("9wl_AiNhYP0"), credit: "Rehab My Patient", check: "" },
    supported_split_squat: { url: yt("vUikQQsXCbg"), credit: "Rehab My Patient", check: "Titled Split Squat Supported. Easier version of the guided split squat." },
    hamstring_stretch: { url: yt("9la2EdGZ-bc"), credit: "Rehab My Patient", check: "Uses a chair. Our cue is standing, heel forward. Reject if the setup differs too much." },
    wall_pushup:    { url: yt("NL8IRKjLPf0"), credit: "NHS", check: "Titled standing press-up (NHS Strength and Flex)." }
  };
  var X = D.exercises;
  Object.keys(CLIPS).forEach(function (id) {
    if (!X[id] || X[id].demo) return; // never overwrite a clip that's already there
    var c = CLIPS[id];
    X[id].demo = { url: c.url, start_s: 0, end_s: null, credit: c.credit, credit_url: c.url, check: c.check }; // credit links to the original video page
  });
  /* Guided moves with no good clip yet (still looking, or film our own). low: written cues are probably enough. */
  D.demo_gaps = [
    "hip_hinge_reach", "slow_squat", "step_back_lunge_reach", "split_squat", "floor_w", "kneeling_plank",
    "chest_stretch", "hinge_1leg_chair", "calf_raise", "side_plank_knees", "step_touch", "punches",
    "step_jack", "knee_drive", "side_lunge", "chest_press", "rear_delt_machine", "ab_crunch_machine", "db_farmer_carry",
    "pause_side_lunge", "db_side_lunge", "scap_pullup", // Programmer 27 Dec (library v0.5)
    "rfe_split_squat", "one_leg_box_squat", // Programmer 29 Dec (strength-bw-v1)
    { id: "walk_breathing", low: true }, { id: "bike", low: true }, { id: "treadmill_walk", low: true }
  ];
})(window.SF_DATA);
