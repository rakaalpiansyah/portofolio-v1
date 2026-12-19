"""Gait in portrait coordinates, also used to set web travel per stride."""
from math import acos, atan2, cos, pi, sin

CLIPS = {
    'idle': 8, 'wave': 8, 'sit': 8, 'sleep': 8, 'joy': 8, 'lift': 8,
    'walk': 24, 'settle': 24, 'doze': 16, 'climb': 24, 'start': 12, 'stop': 12,
    'mount': 12, 'fall': 8, 'land': 12, 'jump': 24,
    'perch': 16, 'swing': 24, 'nod': 12, 'nap': 8, 'prepare': 12,
}
YAW = .96
REACH = 166
THIGH, SHIN = 188, 191
STEP = 2 * REACH * sin(YAW)


def smooth(x):
    x = min(1, max(0, x))
    return x*x*(3-2*x)


def leg_angles(forward, down, sole):
    """Two-link inverse kinematics from the hip to the planted ankle."""
    cosine = (forward**2 + down**2 - THIGH**2 - SHIN**2)/(2*THIGH*SHIN)
    assert -1.00001 <= cosine <= 1.00001, (forward, down)
    knee = acos(min(1, max(-1, cosine)))
    hip = -atan2(forward, down) - atan2(SHIN*sin(knee), THIGH+SHIN*cos(knee))
    return hip, knee, sole - hip - knee


def gait(name, u, side):
    # The stance foot travels backward exactly as far as the character progresses.
    if name == 'walk':
        phase = (u + (.5 if side > 0 else 0)) % 1
        swing = max(0, 2*phase-1)
        reach = -cos(pi*swing) if swing else 1 - 4*phase
        drop = 10 + 34*cos(2*pi*u)**2
    else:
        starting = name == 'start'
        a = u if starting else 1-u
        moving = side == (-1 if starting else 1)
        swing = u if moving else 0
        reach = (smooth(a) if moving else -a*a) * (1 if starting else -1)
        drop = 44*smooth(a)
    lift = sin(pi*swing)**2
    forward = REACH * reach
    angles = leg_angles(forward, THIGH+SHIN-drop-81*lift, .27*sin(2*pi*swing)*lift)
    return drop, reach, angles


def seated(amount):
    # Fold the knees before extending the lower legs. Keep the heels at floor level.
    bend = .81*sin(pi*amount)
    hip = -1.46*amount - bend
    shin = -1.46*amount + bend
    sole = -1.46*amount**2
    heel = 108*cos(sole) - 70*sin(sole)
    drop = THIGH*(1-cos(hip)) + SHIN*(1-cos(shin)) + 108-heel
    return drop, (hip, shin-hip, sole-shin)

def climb(u, side):
    # Project both grips onto a single wall, with the opposite foot supporting each reach.
    phase = (u + (.5 if side > 0 else 0)) % 1
    loose = max(0, 2*phase-1)
    height = -cos(pi*loose) if loose else 1-4*phase
    return height, sin(pi*loose)**2


def arm_angles(forward, up):
    upper, lower = 158, 168
    elbow = acos((forward**2 + up**2 - upper**2 - lower**2)/(2*upper*lower))
    shoulder = -atan2(forward, -up) + atan2(lower*sin(elbow),upper+lower*cos(elbow))
    return shoulder, atan2(55,159)-elbow

def dangling(amount, swing):
    # Raise thighs to the ledge. The shin swings around the knee with a relaxed ankle.
    hip = -1.49 * amount
    shin = (.12 + .81*swing) * amount
    foot = (.17 + .45*swing) * amount
    return 118*amount, (hip, shin-hip, foot-shin)
