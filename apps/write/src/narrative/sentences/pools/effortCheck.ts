/**
 * Effort check sentence pools ("Are you doing too much, not enough, or enough?").
 * Engine-owned. Deterministically selected based on relay chain conditions.
 */

export const FRICTION_VALUE_TRANSLATION_POOL = [
  "The value is in here, you know what this is worth. The question is whether they can see it from where they're sitting without you connecting the dots more explicitly. Some people will get it immediately. Others need that last step of 'here's specifically what this does for you' handed to them before it clicks. Not your fault, just worth knowing.",
  "What this offers is real. But there's a gap between what you know it does and what they'll automatically understand it does for their specific situation. That translation step, from feature or offer to personal outcome, isn't fully in here yet. Whether that matters depends on how much they already know about you.",
  "The goods are present. The 'so what for me specifically' isn't fully there yet. Some recipients will make that leap themselves. Others will read this, think 'that sounds interesting,' and then never follow up because they didn't feel the specific pull toward their own situation. You know your audience better than anyone.",
  "This is clear to you because you know the whole picture. The person on the other end is working from less context. The value is described, it's not quite translated yet into what it means for them personally. Whether that gap is worth closing depends on who this is and how much work they're willing to do.",
  "You know exactly what this is worth. They might need one more step, what does this actually do for them, in their context, in their world. That step isn't here yet. For some people that's fine. For others it's the reason the message doesn't land as hard as it should.",
  "The value is there. The translation isn't fully complete, it still requires them to make a leap from 'this is a thing that exists' to 'this is relevant to me specifically.' Some people make that leap. Some don't. Worth thinking about who you're dealing with.",
];

export const FRICTION_TIMING_OBSCURITY_POOL = [
  "There's no 'why now' in here. Without it, this message could get read, appreciated, and then set aside with a mental note to come back to it. Which is code for never. The timing anchor, why this is worth thinking about today specifically, is missing. Whether that's a problem depends on how urgent this actually is.",
  "This message is floating without a time context. It could have been sent last week. It could be sent next month. When something has no urgency, people file it in the 'when I have time' pile, and that pile grows without being cleared. A reason for the timing changes that dynamic.",
  "No obvious reason for why this is hitting their inbox today. Not a fatal flaw, sometimes the message doesn't need a timing anchor. But for anyone juggling a lot, 'no particular reason right now' is easy to deprioritize. Worth thinking about whether there's a 'why now' that should be in here.",
  "The message doesn't establish a time context, which makes it easy to defer. Some recipients will engage anyway because the value is clear. Others will see it as something they can always get back to, and they won't. The timing anchor is the difference between those two outcomes sometimes.",
  "Without a reason for why this matters right now, the message becomes patient. And patient messages can wait a long time. That's not always your fault, some things genuinely have no urgency. But if this matters soon, something in here should say so without manufacturing urgency that isn't real.",
  "No timing signal in here. That means they have full permission to come back to it whenever. Will they? Depends on them, not you. But knowing it's missing gives you the option to add it if the stakes call for it.",
];

export const FRICTION_CONTEXT_OMISSION_POOL = [
  "This message assumes a certain amount of shared context that might not be there. If they've been tracking every conversation closely, they'll follow. If they've been distracted or stretched thin recently, there might be a gap between where you're starting and where they are. Not your fault either way, just worth knowing going in.",
  "The setup is light. For someone fully caught up and paying close attention, it works fine. For someone who's had a busy week and hasn't been in the weeds of this lately, it might land slightly out of context. Whether that's a concern depends on how you've been staying in touch.",
  "Some people need a 'here's where we are' before they can process 'here's where we're going.' This message skips the first part and gets to the second. For the right reader, that's efficient. For others, it might create a half-second of 'wait, what are we talking about again?' You know which one this person is.",
  "Context is a little thin. Not missing, but light. If they're carrying the full history of this in their head, you're fine. If they've got seventeen other things going on and this hits them cold, there could be a small catch-up moment before they're with you. Just something to keep in mind.",
  "This assumes they're as caught up as you are. Sometimes that's true. Sometimes people have been half-checked out on something without fully realizing it, and then a message like this lands like it skipped a step. Worth considering how present they've been lately.",
  "Light on context. Could be totally fine depending on how fresh this conversation is for them. Could create a small 'where did this come from?' moment if they've been out of it lately. You know the relationship, you'll know which one this is.",
];

export const FRICTION_CONTEXT_CARRYOVER_POOL = [
  "This reads a little more like a fresh start than a continuation of something ongoing. Some of the context from previous conversations didn't make it into this one, and the reader might feel that shift even if they can't name it. For someone invested in the history, that gap can feel like a reset you didn't announce.",
  "The thread connection is light here. There's a 'we've been talking about this' layer that's missing, which means they might have to do a little mental reconstruction before they're fully with you. That's not always a problem, but it adds a small amount of work to their end before they get to the actual message.",
  "Part of what you've built together didn't show up in this one. Not a failure, just a continuity gap. For some people that creates a micro-moment of 'wait, where did we leave off?' For others they'll just roll with it. Depends on how much the relationship history matters to how they read this.",
  "This one could have benefited from a small acknowledgment of where things left off. Not a full recap, just enough to signal 'I remember where we are.' Without it, the message is technically clear but might feel a little discontinuous to someone who's been investing in the conversation.",
  "The history you've built together is a little invisible in this message. It reads more like an introduction to something than a continuation of it. Whether that matters here depends on how much the relationship carries the context versus how much the message needs to.",
  "Thread dropped a little. Feels more cold start than warm continuation. For some readers that creates small friction before they even get to the point. Worth noting, but not necessarily worth fixing depending on the context.",
];

export const FRICTION_RELATIONAL_MEMORY_POOL = [
  "There's not a lot in here that says 'I see you specifically, not just the inbox I'm sending this to.' That kind of personal recognition is small, but some people track it more than they let on, especially in ongoing professional relationships. It doesn't have to be much. Just enough to signal that you're paying attention to them as a person.",
  "The acknowledgment of them as an individual is a little quiet in here. For someone who already feels like they have a strong connection with you, that won't register. For someone who's been wondering whether the relationship is as mutual as they thought, it might land with a small absence where something could have been.",
  "No real 'I've been paying attention to you specifically' moment in this message. That might be totally fine. Or it might matter, depending on who this person is and how they experience professional relationships. Some people feel that absence without being able to name it, and it affects how much they want to engage.",
  "Could have been sent to a couple of different people with small changes. For the ones who notice that, it registers as a small signal about how much they're being thought of specifically. Whether this person is that perceptive depends on them, not you.",
  "The personal recognition is light. Not absent, but not present either. For someone who values feeling acknowledged in a real way before they respond to something professional, that gap can create friction before they even get to the ask.",
  "Not much in here that shows you remember them specifically versus the general situation. Some people notice. Some don't. Depends entirely on who you're dealing with and how much the relationship dynamic matters in this particular message.",
];

export const FRICTION_DECISION_THREAD_POOL = [
  "It's not obvious from this message where things are headed next. They'll read it, understand it, and then sit with a slight 'okay, so what happens now?' that isn't fully answered. For proactive people that's fine, they'll reach out. For everyone else, it might just trail off without a clear next step to hold onto.",
  "The path forward is a little soft at the end. You've said what needed to be said, but the handoff, what they're supposed to do with this information or what comes next, isn't entirely clear. Some people will naturally carry it forward. Others need the next step spelled out before they'll move.",
  "Where's this going? If they have to ask that question after reading, the thread got dropped somewhere. Not because the message is wrong, it's clear. But the forward momentum that makes people want to respond isn't quite there yet. That's a specific and fixable gap.",
  "The decision thread isn't fully intact here. You've moved things forward, but the landing point is a little loose, and loose landing points give people permission to say 'I'll get to this later.' Whether that's acceptable depends on how much this needs to land with momentum versus just with clarity.",
  "Good message without a strong enough 'and therefore...' at the end. The point is made. The next step is soft. For someone already engaged and bought in, they'll fill in the gap. For someone who needs a little nudge to know what to do with this, it might just sit.",
  "Thread dropped a little at the end. The 'here's what we do next' signal is light. Some people will figure it out. Others will wait for you to tell them. You know which one this person is.",
];

export const FRICTION_EMOTIONAL_PRECISION_POOL = [
  "The tone and the situation aren't quite tracking together. Subtle, and most people won't be able to name it, but some readers have a tuned antenna for when the emotional register of a message doesn't match the actual moment. That small mismatch can create a 'something feels slightly off' response without them knowing why.",
  "The emotional pitch in this message is a little disconnected from where things actually are. Not dramatically off, just slightly misaligned. For a perceptive reader, that creates a quiet friction. It's like background noise that makes it a little harder to fully settle into what you're saying.",
  "What the message is asking for emotionally doesn't quite match what the moment calls for. It might be warmer than the situation warrants, or more formal than the relationship supports, or more urgent than the context explains. Small mismatches like this don't usually kill a message, but they can make it feel like it came from slightly outside the situation.",
  "There's a slight mismatch between the energy this message carries and where things actually are. Whether that lands as 'off' or just 'a little formal' or 'a little casual' depends on the reader. Perceptive people feel it. Others roll right through. You know which one you're dealing with.",
  "The tone isn't fully calibrated to the moment. Not wrong in a loud way, just slightly mismatched in a quiet way. For someone emotionally attuned to how professional communication is supposed to feel, that can create resistance before they even get to the substance of the message.",
  "Emotional register is a little off from the real context. Could slide by unnoticed. Could create a small 'this feels slightly weird' moment for a more perceptive reader. Just worth knowing it's there.",
];

export const FRICTION_RTI_BLOCKED_POOL = [
  "The ask came in before the 'why you should care' did. That's the most common reason people don't respond to things they actually should respond to, not because the message is bad, but because it asked before it earned the right to ask. That gap is worth looking at before you send this.",
  "The balance of give and take is off in this one. You're asking for something before they've been given enough reason to move. That's not a character flaw, it's a structural issue, and it's common. It showed up because it matters. Whether it matters enough to address depends on the strength of the existing relationship.",
  "You're asking before they've been given a reason to say yes. For a high-trust relationship, that's totally fine, the runway is already there. For something newer or more formal, that gap between what you're asking and what you've given them first can create quiet resistance. Worth knowing before you send it.",
  "The ask is ahead of the setup. Whether that's a problem depends on whether they already trust you enough to move without more context. If yes, send it. If you're still earning that trust, the gap is real and it's the most common reason good messages don't get the response they deserve.",
  "Asking before earning is the most common failure mode in professional communication, and it's invisible to the sender because from your side the value is obvious. It's not obvious from their side yet. That's the tension here. Whether it's worth addressing is your call, you know the relationship.",
  "The reciprocity balance showed up here. You're asking for something before the exchange feels even. For some relationships that's completely fine. For others it's exactly why things stall. You know which one this is.",
];
