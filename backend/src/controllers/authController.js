import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import ReminderPreference from '../models/ReminderPreference.js';
import { signToken } from '../middleware/auth.js';
import { recordAudit } from '../utils/auditHelper.js';

export async function register(req, res, next) {
  try {
    const { name, email, password, nationalityCode, nationalityName, phone } = req.body;
    const exists = await User.findOne({ email: email.toLowerCase() });
    if (exists) {
      return res.status(409).json({ success: false, message: 'An account with this email already exists' });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({
      name,
      email: email.toLowerCase(),
      passwordHash,
      role: 'traveller',
      nationalityCode: (nationalityCode || 'IN').toUpperCase(),
      nationalityName: nationalityName || 'India',
      phone: phone || '',
      isDemoAccount: false,
    });

    await ReminderPreference.create({ user: user._id });
    await recordAudit({ actor: user, action: 'USER_REGISTERED', targetType: 'User', targetId: user._id });

    const token = signToken(user);
    return res.status(201).json({
      success: true,
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        nationalityCode: user.nationalityCode,
        nationalityName: user.nationalityName,
        isDemoAccount: user.isDemoAccount,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash');
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }
    if (user.role === 'admin') {
      return res.status(403).json({ success: false, message: 'Administrators must sign in via the Admin Portal' });
    }
    if (user.status === 'blocked') {
      return res.status(403).json({ success: false, message: 'Account has been blocked by administrator' });
    }
    user.lastActiveAt = new Date();
    await user.save();

    const token = signToken(user);
    return res.json({
      success: true,
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        nationalityCode: user.nationalityCode,
        nationalityName: user.nationalityName,
        phone: user.phone,
        isDemoAccount: user.isDemoAccount,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function adminLogin(req, res, next) {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash');
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ success: false, message: 'Invalid administrator credentials' });
    }
    if (user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Administrator role required' });
    }
    user.lastActiveAt = new Date();
    await user.save();

    const token = signToken(user);
    return res.json({
      success: true,
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isDemoAccount: user.isDemoAccount,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getMe(req, res) {
  return res.json({ success: true, user: req.user });
}

export async function updateProfile(req, res, next) {
  try {
    const allowed = ['name', 'nationalityCode', 'nationalityName', 'phone'];
    const updates = {};
    for (const k of allowed) {
      if (req.body[k] !== undefined) updates[k] = req.body[k];
    }
    if (updates.nationalityCode) updates.nationalityCode = updates.nationalityCode.toUpperCase();
    const user = await User.findByIdAndUpdate(req.user._id, { $set: updates }, { new: true });
    return res.json({ success: true, user });
  } catch (err) {
    next(err);
  }
}
