// server.js
const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cors = require('cors');

const app = express();
app.use(express.json());
app.use(cors());
app.use(express.static('public'));

// MongoDB Connection
mongoose.connect('mongodb://localhost:27017/portfolio', {
  useNewUrlParser: true,
  useUnifiedTopology: true
});

// User Schema - UPDATED with all new fields
const userSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  name: String,
  title: String,
  profileImage: String,
  bio: String,
  about: String,
  experience: Number,
  contactEmail: String,
  github: String,
  linkedin: String,
  twitter: String,
  website: String,
  createdAt: { type: Date, default: Date.now }
});

// Project Schema - UPDATED with all new fields
const projectSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true },
  description: String,
  detailedDescription: String,
  technologies: [String],
  imageUrl: String,
  gallery: [String],
  liveUrl: String,
  githubUrl: String,
  category: String,
  featured: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now }
});

// Skill Schema - UPDATED with all new fields
const skillSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  name: { type: String, required: true },
  level: { type: Number, min: 1, max: 5 },
  category: String,
  icon: String,
  description: String
});

// Blog Schema - UPDATED with all new fields
const blogSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true },
  content: { type: String, required: true },
  excerpt: String,
  image: String,
  tags: [String],
  category: String,
  readTime: Number,
  published: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

const User = mongoose.model('User', userSchema);
const Project = mongoose.model('Project', projectSchema);
const Skill = mongoose.model('Skill', skillSchema);
const Blog = mongoose.model('Blog', blogSchema);

// Middleware to verify JWT token
const authMiddleware = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ error: 'No token provided' });
    
    const decoded = jwt.verify(token, 'your-secret-key');
    req.userId = decoded.userId;
    next();
  } catch (error) {
    res.status(401).json({ error: 'Invalid token' });
  }
};

// AUTH ROUTES
app.post('/api/register', async (req, res) => {
  try {
    const { email, password, name } = req.body;
    const hashedPassword = await bcrypt.hash(password, 10);
    const user = new User({ email, password: hashedPassword, name });
    await user.save();
    res.status(201).json({ message: 'User created successfully' });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post('/api/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user) return res.status(401).json({ error: 'Invalid credentials' });
    
    const isValid = await bcrypt.compare(password, user.password);
    if (!isValid) return res.status(401).json({ error: 'Invalid credentials' });
    
    const token = jwt.sign({ userId: user._id }, 'your-secret-key', { expiresIn: '7d' });
    res.json({ token, user: { id: user._id, email: user.email, name: user.name } });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// USER ROUTES - UPDATED to handle all new fields
app.get('/api/user', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.userId).select('-password');
    res.json(user);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.put('/api/user', authMiddleware, async (req, res) => {
  try {
    const { 
      name, 
      title, 
      profileImage, 
      bio, 
      about, 
      experience, 
      contactEmail, 
      github, 
      linkedin, 
      twitter, 
      website 
    } = req.body;
    
    const user = await User.findByIdAndUpdate(
      req.userId,
      { 
        name, 
        title, 
        profileImage, 
        bio, 
        about, 
        experience, 
        contactEmail, 
        github, 
        linkedin, 
        twitter, 
        website 
      },
      { new: true }
    ).select('-password');
    
    res.json(user);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// PROJECT ROUTES - UPDATED to handle all new fields
app.get('/api/projects', async (req, res) => {
  try {
    const projects = await Project.find().populate('userId', 'name').sort('-createdAt');
    res.json(projects);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.get('/api/projects/my', authMiddleware, async (req, res) => {
  try {
    const projects = await Project.find({ userId: req.userId }).sort('-createdAt');
    res.json(projects);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post('/api/projects', authMiddleware, async (req, res) => {
  try {
    const { 
      title, 
      description, 
      detailedDescription, 
      technologies, 
      imageUrl, 
      gallery, 
      liveUrl, 
      githubUrl, 
      category, 
      featured 
    } = req.body;
    
    const project = new Project({ 
      userId: req.userId,
      title, 
      description, 
      detailedDescription, 
      technologies, 
      imageUrl, 
      gallery, 
      liveUrl, 
      githubUrl, 
      category, 
      featured 
    });
    
    await project.save();
    res.status(201).json(project);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.put('/api/projects/:id', authMiddleware, async (req, res) => {
  try {
    const project = await Project.findOneAndUpdate(
      { _id: req.params.id, userId: req.userId },
      req.body,
      { new: true }
    );
    
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }
    
    res.json(project);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.delete('/api/projects/:id', authMiddleware, async (req, res) => {
  try {
    const project = await Project.findOneAndDelete({ 
      _id: req.params.id, 
      userId: req.userId 
    });
    
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }
    
    res.json({ message: 'Project deleted' });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// SKILL ROUTES - UPDATED to handle all new fields
app.get('/api/skills/my', authMiddleware, async (req, res) => {
  try {
    const skills = await Skill.find({ userId: req.userId });
    res.json(skills);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post('/api/skills', authMiddleware, async (req, res) => {
  try {
    const { name, level, category, icon, description } = req.body;
    
    const skill = new Skill({ 
      userId: req.userId,
      name, 
      level, 
      category, 
      icon, 
      description 
    });
    
    await skill.save();
    res.status(201).json(skill);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.put('/api/skills/:id', authMiddleware, async (req, res) => {
  try {
    const skill = await Skill.findOneAndUpdate(
      { _id: req.params.id, userId: req.userId },
      req.body,
      { new: true }
    );
    
    if (!skill) {
      return res.status(404).json({ error: 'Skill not found' });
    }
    
    res.json(skill);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.delete('/api/skills/:id', authMiddleware, async (req, res) => {
  try {
    const skill = await Skill.findOneAndDelete({ 
      _id: req.params.id, 
      userId: req.userId 
    });
    
    if (!skill) {
      return res.status(404).json({ error: 'Skill not found' });
    }
    
    res.json({ message: 'Skill deleted' });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// BLOG ROUTES - UPDATED to handle all new fields
app.get('/api/blogs', async (req, res) => {
  try {
    const blogs = await Blog.find({ published: true })
      .populate('userId', 'name')
      .sort('-createdAt');
    res.json(blogs);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.get('/api/blogs/my', authMiddleware, async (req, res) => {
  try {
    const blogs = await Blog.find({ userId: req.userId }).sort('-createdAt');
    res.json(blogs);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post('/api/blogs', authMiddleware, async (req, res) => {
  try {
    const { 
      title, 
      content, 
      excerpt, 
      image, 
      tags, 
      category, 
      readTime, 
      published 
    } = req.body;
    
    const blog = new Blog({ 
      userId: req.userId,
      title, 
      content, 
      excerpt, 
      image, 
      tags, 
      category, 
      readTime, 
      published 
    });
    
    await blog.save();
    res.status(201).json(blog);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.put('/api/blogs/:id', authMiddleware, async (req, res) => {
  try {
    const blog = await Blog.findOneAndUpdate(
      { _id: req.params.id, userId: req.userId },
      { ...req.body, updatedAt: Date.now() },
      { new: true }
    );
    
    if (!blog) {
      return res.status(404).json({ error: 'Blog not found' });
    }
    
    res.json(blog);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.delete('/api/blogs/:id', authMiddleware, async (req, res) => {
  try {
    const blog = await Blog.findOneAndDelete({ 
      _id: req.params.id, 
      userId: req.userId 
    });
    
    if (!blog) {
      return res.status(404).json({ error: 'Blog not found' });
    }
    
    res.json({ message: 'Blog deleted' });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📝 MongoDB connected to portfolio database`);
});