# shubham-portfolio

Personal portfolio website — dark techy aesthetic with parallax scrolling.  
Built with vanilla HTML/CSS/JS. Deployed free on Vercel.

## Deploy in 5 minutes

### 1. Create GitHub repo
```bash
git init
git add .
git commit -m "initial portfolio"
git remote add origin https://github.com/Randazer/portfolio.git
git push -u origin main
```

### 2. Deploy on Vercel (free)
1. Go to [vercel.com](https://vercel.com) → sign in with GitHub
2. Click **Add New Project**
3. Import your `portfolio` repo
4. Leave all settings as default → click **Deploy**
5. Your site is live at `https://portfolio-randazer.vercel.app`

### 3. Custom domain (optional, free)
- In Vercel → project → Settings → Domains
- Add `shubhamjain.dev` or similar (~$10/yr on Namecheap)

## What's in here
```
portfolio/
├── index.html      # All sections: Hero, About, Projects, Skills, Experience, Contact
├── style.css       # Dark techy theme, parallax, animations
├── main.js         # Parallax, canvas grid, cursor, scroll reveals, counters
├── vercel.json     # Clean URLs config
└── resume.pdf      # Drop your resume PDF here
```

## Customising
- Update project links in `index.html` with your real GitHub repo URLs
- Replace LinkedIn/GitHub handles with your actual ones (already done)
- Drop your `resume.pdf` in the root folder
- Change stat numbers in the About section to match reality
- Add real project screenshots: replace the `.project-img` divs with `<img>` tags

## Features
- Parallax hero with animated canvas grid + mouse-tracking glow
- Custom cursor (desktop only)
- Scroll-triggered reveal animations
- Animated number counters
- Scrolling skills ticker
- Timeline experience section
- Fully responsive (mobile-friendly)
- Zero dependencies — no frameworks, no npm
