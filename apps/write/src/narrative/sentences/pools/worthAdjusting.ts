/**
 * "Is it worth adjusting?" sentence pools.
 * Engine-owned. Deterministically selected based on relay chain conditions.
 */

export const WORTH_MEANING_HELD_HIGH_FRICTION_POOL = [
  "The message got through. But they're doing more of the carrying than you'd want. Whether that matters depends entirely on who they are and what kind of Tuesday they're having. Some people push through friction without noticing. Others need a cleaner path to stay engaged. You know which one you're dealing with.",
  "Meaning held. That's the foundational win. A lot of the supporting delivery isn't quite there, but the core intent survived. Whether the friction in the delivery is a problem depends on how motivated they are to engage with this. If they're already bought in, you're probably fine. If you're still earning that, worth a look.",
  "The message made it through. The journey was bumpy, but the destination held. For someone who's already paying close attention and values what you're saying, that friction won't stop them. For someone still deciding whether to engage, it might be the thing that tips them toward 'I'll get to this later.' Your call on which one this is.",
  "Core message survived. The delivery has friction working against it. Whether that matters is entirely about the relationship and the stakes. High trust, high relevance, send it. Lower trust, higher stakes, the friction might be worth cleaning up. We can't tell you which this is. You can.",
  "The meaning is there. A lot of other things are making it harder to receive than it needs to be. That doesn't automatically mean it's worth spending more time on, sometimes a message lands despite friction because the relationship carries it. Only you know if that's the case here.",
  "It held together. That's the headline. Whether the friction in the delivery is worth addressing is up to you and what you know about the person on the other end. You have the read. The decision is yours.",
];

export const WORTH_HIGH_FRICTION_WEAK_THREAD_POOL = [
  "On a focused day with a motivated reader, this lands. On a distracted day or with someone who's halfway checked out, you might lose them before they get to what matters. The combination of friction and dropped thread is asking a lot of their attention and patience. Whether you have that credit with this person is the real question.",
  "This is a message that works with the right audience and might stall with the wrong one. The friction is high and the thread continuity is weak, which means the message is asking them to work for it. Some people will. Some won't. That's not a reflection on the message, it's a reflection on the relationship and the moment.",
  "High friction plus dropped thread is a lot to ask of someone in the middle of a busy day. For someone already invested in this conversation, they'll push through. For someone who's been a little disconnected lately, this might feel like starting a race with a hill at the beginning. Worth thinking about whether you want to smooth that before you send.",
  "Both the friction level and the continuity gap showed up here, and together those create a heavier lift for the reader than you'd want. Whether that's worth addressing depends on how much this conversation matters and how much patience you've built up with this person. You know both of those things better than we do.",
  "This is asking them to work a little for it. Not a lot, but some. And with both friction and thread continuity working against you, the work accumulates before they even get to the substance. For someone already on your side, that's no problem. For someone who's still deciding, it might be just enough to create hesitation.",
  "High effort message going to someone who may or may not be in a high-effort mood right now. Only you know which one this is. But going in with that awareness is better than not having it.",
];

export const WORTH_ASKING_BEFORE_EARNING_POOL = [
  "You're asking before they have a reason to care. That's the most common reason people don't respond to things they genuinely should. It's not that the message is bad, it's that the sequence got reversed. The ask came before the setup that would make it feel earned. Whether fixing that is worth five more minutes depends on how much this matters.",
  "The value exchange is off. They're being asked to give before they've been given enough to feel like giving is reasonable. That gap is invisible to the sender, because from your side, the value is obvious. It's not obvious from theirs yet. That's the friction. Whether it matters here depends on the relationship and the stakes.",
  "Ask is ahead of the setup. This is the most structurally significant thing in the message, and it's the most common reason well-written messages don't get responses. Whether you want to address it or send it as-is depends on how much runway you've built with this person already.",
  "You're at the front of a line they didn't know they were in. For high-trust, high-familiarity relationships, that's totally fine, you've earned the shortcut. For anything still in progress, that gap between what you're asking and what you've given first is real. You know where this relationship is. Act accordingly.",
  "The give hasn't quite matched the ask yet. That doesn't mean the message fails, it means it's relying on the existing relationship to carry the gap. If that relationship is strong enough, you're fine. If you're still building it, this is the most important thing to look at before you send.",
  "Reciprocity is the fundamental driver of professional communication, and this one is running slightly out of balance. Whether that balance matters here is your call, you have context we don't. But knowing the gap exists before you send it is better than finding out after.",
];

export const WORTH_ALL_PASSING_POOL = [
  "Honestly? This looks good. Everything came back clean, nothing worth flagging. That's not nothing, most messages carry at least some friction somewhere. Yours isn't carrying much. Send it and stop looking for problems that aren't there.",
  "Clean across the board. There's nothing in here holding you back, no friction stacking up, no thread dropped, no balance off. The only thing between you and sending this is you. So go. It's ready.",
  "No friction. No dropped threads. No misalignment between what you meant and what they'll receive. Nothing to push back on, and that's the result you came here for. Don't second-guess something that's already right.",
  "This one is a yes. You know the message. You know the person. What are you waiting for? Sometimes the answer is just 'send it' and this is one of those times. Don't manufacture a problem where there isn't one.",
  "All green. The message is doing its job across the board. That doesn't happen automatically, you wrote something that works. Own that and move forward. The only thing left is hitting send.",
  "You did the work. The result agrees. Don't talk yourself out of something that's already right. Send it.",
];

export const WORTH_SHORT_CLAIMABLE_POOL = [
  "Short and direct. There's not a lot here to evaluate beyond the basics, and that's not a bad thing. Whether this needs more context or setup depends entirely on the relationship and what's already been established between you two. You know that better than anything on this screen.",
  "This is brief, and brief messages live or die on the relationship carrying them. If you've got the trust built up, this lands just fine. If you're still building it, a little more context might do the work for you. Either way, you know the situation better than we do.",
  "Not much to work with here, and that's okay. A short message to the right person at the right time is often the best move. Whether this is that moment is something only you can answer. The brevity isn't a problem if the relationship is doing its job.",
  "Direct. To the point. Whether that's a strength or a gap depends on who's reading it and how much context they're already carrying. Some people love a short, clean ask. Others need a little more before they feel comfortable responding. You know which one you're dealing with.",
  "You kept it short. That's a choice, and sometimes it's exactly the right one. There's not enough here to say much about the delivery either way, but that's the nature of brief messages. The relationship does most of the heavy lifting on something like this. You know whether it can.",
  "Brief messages are a bet on the relationship. If the trust is there, this is all you need. If you're still earning it, a little more setup goes a long way. That's not a criticism of the message, it's just the reality of how short asks work. You know where you stand with this person.",
];

export const WORTH_ONE_PASSING_MOST_NOT_POOL = [
  "A lot of what was checked came back with something to say. That's a high friction-to-signal ratio, and it means they're being asked to do a lot of work to get to what you actually mean. Not unsalvageable, but it's worth knowing what you're sending into before you send it.",
  "A lot working against this one. Not a broken message, the core meaning made it through, but the delivery is carrying more friction than you'd want in most situations. Whether that's acceptable depends on the relationship and how much you trust them to push through it.",
  "The ratio here is rough. Most of what was evaluated came back flagging something. For the right person already fully bought in, they'll wade through it. For anyone still deciding whether to stay engaged, this might be the message that makes them quietly opt out. Only you know which side of that this person is on.",
  "This is asking a lot of the recipient. Friction showed up across almost every dimension, and that accumulates in the reading experience even if the reader can't name it. Whether you want to clean some of that up is your call. The option is there.",
  "Not the strongest hand to play. Still playable, the meaning survived, and sometimes relationships carry what the message can't. But going in knowing the message has friction stacked against it is better than going in assuming it's fine. You're not assuming it's fine anymore. That's the value of this.",
  "Most of what was evaluated flagged something. That's a lot. Whether you address it or send it as-is is your decision. We're just making sure you're making that decision with the full picture in front of you.",
];
