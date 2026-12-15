/* Simply Fitness workout library.
 * Shape follows the Workout Programmer's draft (Slack #all-fitness, 2026-12-14):
 *   workout: { id, title, duration_min, level, equipment[], intensity_target, status,
 *     blocks: [ { type: warmup|main|cooldown, format: timed_list|circuit,
 *       rounds?, rest_between_rounds_s?, steps: [ { exercise_id, work_s, rest_s, note? } ] } ] }
 *   exercises: { "<id>": { name, cues[<=3], easier: id|null, harder: id|null } }
 * All times in seconds. The app adds a 30 s "Get ready" at the start.
 * status: "programmer" = from the Workout Programmer; "placeholder" = built by the App Developer
 * from the same moves until the Programmer sends the real version.
 */
window.SF_DATA = {
  version: "0.2",
  prep_s: 30,
  exercises: {
    march: { name: "March in place", cues: ["Tall posture", "Swing your arms", "Breathe easy"], easier: null, harder: null },
    arm_circles: { name: "Arm circles", cues: ["Small circles, getting bigger", "Switch direction halfway"], easier: null, harder: null },
    hip_hinge_reach: { name: "Hip hinge reach", cues: ["Soft knees", "Push hips back, reach forward", "Flat back"], easier: null, harder: null },
    slow_squat: { name: "Slow squat (3 s down)", cues: ["Count 3 on the way down", "Knees follow toes", "Stand tall at the top"], easier: "chair_sit_to_stand", harder: null },
    step_back_lunge_reach: { name: "Step-back lunge + reach", cues: ["Small step back", "Reach both arms up", "Alternate legs"], easier: null, harder: null },
    squat: { name: "Squat", cues: ["Feet shoulder-width", "Sit hips back and down", "Drive up through your heels"], easier: "chair_sit_to_stand", harder: "pause_squat" },
    chair_sit_to_stand: { name: "Chair sit-to-stand", cues: ["Sit to a sturdy chair", "Stand without using your hands if you can", "Control the sit"], easier: null, harder: "squat" },
    pause_squat: { name: "Squat with 2 s pause", cues: ["Pause 2 s at the bottom", "Chest up", "Drive up fast"], easier: "squat", harder: null },
    incline_pushup: { name: "Incline push-up", cues: ["Hands on a counter or sturdy chair", "Body in one straight line", "Chest to the edge"], easier: "wall_pushup", harder: "knee_pushup" },
    wall_pushup: { name: "Wall push-up", cues: ["Hands on the wall at chest height", "Step feet back", "Elbows at about 45°"], easier: null, harder: "incline_pushup" },
    knee_pushup: { name: "Knee push-up", cues: ["Knees on the floor", "Straight line knees to head", "Lower your chest, not your hips"], easier: "incline_pushup", harder: null },
    glute_bridge: { name: "Glute bridge", cues: ["Feet flat, close to hips", "Squeeze glutes to lift", "Don't arch your lower back"], easier: null, harder: "single_leg_bridge" },
    single_leg_bridge: { name: "Single-leg bridge", cues: ["One foot down, other leg straight", "Hips stay level", "Switch sides at halfway beep"], easier: "glute_bridge", harder: null },
    split_squat: { name: "Split squat", cues: ["Staggered stance", "Drop the back knee straight down", "Switch sides at halfway beep"], easier: "supported_split_squat", harder: "reverse_lunge" },
    supported_split_squat: { name: "Split squat (hold a chair)", cues: ["Hold a chair for balance", "Small range is fine", "Switch sides at halfway beep"], easier: null, harder: "split_squat" },
    reverse_lunge: { name: "Reverse lunge", cues: ["Step back, drop the knee", "Push through the front heel", "Alternate legs"], easier: "split_squat", harder: null },
    bird_dog: { name: "Bird dog", cues: ["Hands and knees", "Reach opposite arm and leg", "Keep hips still"], easier: "bird_dog_arms", harder: null },
    bird_dog_arms: { name: "Bird dog (arms only)", cues: ["Hands and knees", "Reach one arm forward at a time", "Keep your back flat"], easier: null, harder: "bird_dog" },
    kneeling_plank: { name: "Kneeling plank", cues: ["Forearms and knees down", "Straight line knees to head", "Brace your stomach"], easier: "incline_plank", harder: "full_plank" },
    incline_plank: { name: "Incline plank", cues: ["Hands on a counter or chair", "Body straight", "Breathe steadily"], easier: null, harder: "kneeling_plank" },
    full_plank: { name: "Full plank", cues: ["Forearms and toes", "Squeeze glutes", "Don't let hips sag"], easier: "kneeling_plank", harder: null },
    walk_breathing: { name: "Easy walk + breathing", cues: ["Walk slowly in place", "Breathe in for 4", "Breathe out for 6"], easier: null, harder: null },
    quad_stretch: { name: "Quad stretch", cues: ["Hold a wall for balance", "Heel toward glute", "Switch sides at halfway beep"], easier: null, harder: null },
    hamstring_stretch: { name: "Hamstring stretch", cues: ["Heel forward, toes up", "Hinge at the hips", "Gentle stretch, no pain"], easier: null, harder: null },
    chest_stretch: { name: "Doorway chest stretch", cues: ["Forearm on the door frame", "Step gently through", "Switch sides at halfway beep"], easier: null, harder: null },
    childs_pose: { name: "Child's pose", cues: ["Knees wide, sit back on heels", "Arms long", "Slow breaths"], easier: null, harder: null }
  },
  workouts: [
    {
      id: "full_body_starter_a_30",
      title: "Full Body Starter A",
      duration_min: 30,
      level: "beginner",
      status: "programmer",
      equipment: ["bodyweight", "sturdy chair or counter (helpful)"],
      intensity_target: "Effort about 5–6 out of 10: you can talk in short sentences but can't sing.",
      blocks: [
        { type: "warmup", format: "timed_list", steps: [
          { exercise_id: "march", work_s: 60, rest_s: 0 },
          { exercise_id: "arm_circles", work_s: 45, rest_s: 0 },
          { exercise_id: "hip_hinge_reach", work_s: 45, rest_s: 0 },
          { exercise_id: "slow_squat", work_s: 60, rest_s: 0 },
          { exercise_id: "step_back_lunge_reach", work_s: 60, rest_s: 0 },
          { exercise_id: "march", work_s: 30, rest_s: 0 }
        ]},
        { type: "main", format: "circuit", rounds: 3, rest_between_rounds_s: 60, steps: [
          { exercise_id: "squat", work_s: 40, rest_s: 20 },
          { exercise_id: "incline_pushup", work_s: 40, rest_s: 20 },
          { exercise_id: "glute_bridge", work_s: 40, rest_s: 20 },
          { exercise_id: "split_squat", work_s: 40, rest_s: 20, note: "Switch sides at the halfway beep" },
          { exercise_id: "bird_dog", work_s: 40, rest_s: 20 },
          { exercise_id: "kneeling_plank", work_s: 40, rest_s: 20 }
        ]},
        { type: "cooldown", format: "timed_list", steps: [
          { exercise_id: "walk_breathing", work_s: 60, rest_s: 0 },
          { exercise_id: "quad_stretch", work_s: 60, rest_s: 0, note: "30 s each side" },
          { exercise_id: "hamstring_stretch", work_s: 60, rest_s: 0 },
          { exercise_id: "chest_stretch", work_s: 45, rest_s: 0 },
          { exercise_id: "childs_pose", work_s: 45, rest_s: 0 }
        ]}
      ]
    },
    {
      id: "full_body_starter_a_45",
      title: "Full Body Starter A (45)",
      duration_min: 45,
      level: "beginner",
      status: "placeholder",
      equipment: ["bodyweight", "sturdy chair or counter (helpful)"],
      intensity_target: "Effort about 5–6 out of 10.",
      blocks: [
        { type: "warmup", format: "timed_list", steps: [
          { exercise_id: "march", work_s: 60, rest_s: 0 },
          { exercise_id: "arm_circles", work_s: 45, rest_s: 0 },
          { exercise_id: "hip_hinge_reach", work_s: 45, rest_s: 0 },
          { exercise_id: "slow_squat", work_s: 60, rest_s: 0 },
          { exercise_id: "step_back_lunge_reach", work_s: 60, rest_s: 0 },
          { exercise_id: "march", work_s: 30, rest_s: 0 }
        ]},
        { type: "main", format: "circuit", rounds: 4, rest_between_rounds_s: 60, steps: [
          { exercise_id: "squat", work_s: 40, rest_s: 20 },
          { exercise_id: "incline_pushup", work_s: 40, rest_s: 20 },
          { exercise_id: "glute_bridge", work_s: 40, rest_s: 20 },
          { exercise_id: "split_squat", work_s: 40, rest_s: 20, note: "Switch sides at the halfway beep" },
          { exercise_id: "bird_dog", work_s: 40, rest_s: 20 },
          { exercise_id: "kneeling_plank", work_s: 40, rest_s: 20 }
        ]},
        { type: "main", format: "circuit", rounds: 2, rest_between_rounds_s: 0, steps: [
          { exercise_id: "march", work_s: 40, rest_s: 20, note: "Pick up the pace" },
          { exercise_id: "squat", work_s: 40, rest_s: 20 },
          { exercise_id: "glute_bridge", work_s: 40, rest_s: 20 },
          { exercise_id: "kneeling_plank", work_s: 40, rest_s: 20 }
        ]},
        { type: "cooldown", format: "timed_list", steps: [
          { exercise_id: "walk_breathing", work_s: 60, rest_s: 0 },
          { exercise_id: "quad_stretch", work_s: 60, rest_s: 0, note: "30 s each side" },
          { exercise_id: "hamstring_stretch", work_s: 60, rest_s: 0 },
          { exercise_id: "chest_stretch", work_s: 45, rest_s: 0 },
          { exercise_id: "childs_pose", work_s: 45, rest_s: 0 }
        ]}
      ]
    },
    {
      id: "full_body_starter_a_60",
      title: "Full Body Starter A (60)",
      duration_min: 60,
      level: "beginner",
      status: "placeholder",
      equipment: ["bodyweight", "sturdy chair or counter (helpful)"],
      intensity_target: "Effort about 5–6 out of 10.",
      blocks: [
        { type: "warmup", format: "timed_list", steps: [
          { exercise_id: "march", work_s: 60, rest_s: 0 },
          { exercise_id: "arm_circles", work_s: 45, rest_s: 0 },
          { exercise_id: "hip_hinge_reach", work_s: 45, rest_s: 0 },
          { exercise_id: "slow_squat", work_s: 60, rest_s: 0 },
          { exercise_id: "step_back_lunge_reach", work_s: 60, rest_s: 0 },
          { exercise_id: "march", work_s: 30, rest_s: 0 }
        ]},
        { type: "main", format: "circuit", rounds: 4, rest_between_rounds_s: 60, steps: [
          { exercise_id: "squat", work_s: 40, rest_s: 20 },
          { exercise_id: "incline_pushup", work_s: 40, rest_s: 20 },
          { exercise_id: "glute_bridge", work_s: 40, rest_s: 20 },
          { exercise_id: "split_squat", work_s: 40, rest_s: 20, note: "Switch sides at the halfway beep" },
          { exercise_id: "bird_dog", work_s: 40, rest_s: 20 },
          { exercise_id: "kneeling_plank", work_s: 40, rest_s: 20 }
        ]},
        { type: "main", format: "circuit", rounds: 3, rest_between_rounds_s: 60, steps: [
          { exercise_id: "step_back_lunge_reach", work_s: 40, rest_s: 20 },
          { exercise_id: "incline_pushup", work_s: 40, rest_s: 20 },
          { exercise_id: "glute_bridge", work_s: 40, rest_s: 20 },
          { exercise_id: "bird_dog", work_s: 40, rest_s: 20 },
          { exercise_id: "squat", work_s: 40, rest_s: 20 },
          { exercise_id: "kneeling_plank", work_s: 40, rest_s: 20 },
          { exercise_id: "march", work_s: 40, rest_s: 20, note: "Pick up the pace" }
        ]},
        { type: "cooldown", format: "timed_list", steps: [
          { exercise_id: "walk_breathing", work_s: 60, rest_s: 0 },
          { exercise_id: "quad_stretch", work_s: 60, rest_s: 0, note: "30 s each side" },
          { exercise_id: "hamstring_stretch", work_s: 60, rest_s: 0 },
          { exercise_id: "chest_stretch", work_s: 45, rest_s: 0 },
          { exercise_id: "childs_pose", work_s: 45, rest_s: 0 }
        ]}
      ]
    }
  ],
  /* Placeholder until the Programmer posts real rules. */
  progression: { up_after_easy: 2, down_after_hard: 1, levels: ["easier", "standard", "harder"] }
};
