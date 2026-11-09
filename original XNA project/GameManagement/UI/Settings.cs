using System;
using GameManagement;
using Microsoft.Xna.Framework.Graphics;
using Microsoft.Xna.Framework;
using GameManagement.UI;

namespace UI
{
    public static class Settings
    {
        private static ResourceManager m = GameEnvironment.ResourceManager;
        public static SpriteFont textfont { get { return GameEnvironment.ResourceManager.getResource<SpriteFont>("font1"); } }
        public static Window StandardWindow(Rectangle Pos)
        {
            return new Window(standardWindowSettings, Pos);
        }
        public static WindowSettings standardWindowSettings
        {
            get
            {
                Texture2D
                box = m.getResource<Texture2D>("UI/box_wood"),
                buttons = m.getResource<Texture2D>("UI/box_wood_buttons"),
                slider = m.getResource<Texture2D>("UI/ui_slider"),
                arrows = m.getResource<Texture2D>("UI/button_arrow");
                return (new WindowSettings(box, buttons, slider));
            }
        }
        public static Texture2D standardUIBox { get { return m.getResource<Texture2D>("UI/box_wood"); } }
        public static Texture2D tooltip { get { return m.getResource<Texture2D>("UI/Tooltip"); } }
        public static Texture2D standardButton { get { return m.getResource<Texture2D>("UI/buttons_wood"); } }
        public static Texture2D SearchBarBox { get { return m.getResource<Texture2D>("UI/box_text"); } }
        public static Texture2D pixel { get { return m.getResource<Texture2D>("UI/white"); } }
        public static Texture2D buttonhighlights { get { return m.getResource<Texture2D>("UI/buttonhighlights"); } }
        public static ButtonWindowObject button(string name, Action click = null) { return new ButtonWindowObject(standardButton, textfont, name, click); }
    }
}
