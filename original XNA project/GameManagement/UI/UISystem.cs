using System;
using System.Collections.Generic;
using System.Linq;
using Microsoft.Xna.Framework;
using Microsoft.Xna.Framework.Audio;
using Microsoft.Xna.Framework.Content;
using Microsoft.Xna.Framework.GamerServices;
using Microsoft.Xna.Framework.Graphics;
using Microsoft.Xna.Framework.Input;
using Microsoft.Xna.Framework.Media;
using GameManagement.GameObjects;
using GameManagement;

namespace UI
{
    public class UISystem
    {
        public List<Window> Windows = new List<Window>(), removelist = new List<Window>(), addlist = new List<Window>();
        private bool closing;
        public void Draw(GameTime gameTime, SpriteBatch s)
        {
            foreach (Window window in Windows)
            {
                window.Draw(s);
            }
        }
        public void Update(GameTime gameTime)
        {
            bool updated = false;
            Window newfirst = null;
            Windows.Reverse();
            foreach (Window window in Windows)
            {
                if (window.settings.closed)
                    removelist.Add(window);
                else if (updated == false)
                {
                    Rectangle old = window.PositionBox;
                    window.Update(gameTime);
                    if (window.interacted)
                    {
                        updated = true;
                    }
                    if (window.PositionBox!=old)
                        newfirst = window;
                }
            }
            Windows.Reverse();
            if (newfirst != null)
            {
                Windows.Remove(newfirst);
                Windows.Add(newfirst);
            }
            foreach (Window window in removelist)
            {
                Windows.Remove(window);
            }
            foreach (Window window in addlist)
            {
                Windows.Add(window);
            }
            removelist.Clear();
            addlist.Clear();
            if (closing)
                Windows.Clear();
        }
        public void Add(Window w)
        {
            addlist.Add(w);
        }
        public void Remove(Window w)
        {
            removelist.Add(w);
        }
        public void ForceClose()
        {
            closing = true;
        }
        public bool Interacted
        {
            get
            {
                foreach (Window window in Windows)//most beautiful line of code ever
                {
                    if (window.interacted) return true;
                }
                return false;
            }
        }
    }
}
