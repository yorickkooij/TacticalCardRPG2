using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using UI;
using Microsoft.Xna.Framework;

namespace GameManagement.UI
{
    public static class Warning
    {
        public static void Warn(string Warning)
        {
            Rectangle r = new Rectangle(Camera.Get.resolution.X/4,Camera.Get.resolution.Y/4,Camera.Get.resolution.X/2,Camera.Get.resolution.Y/2);
            Window w = new Window(Settings.standardWindowSettings, r);
            ButtonWindowObject close = new ButtonWindowObject(Settings.standardButton,Settings.textfont,"Close");
            close.whenClicked = () => w.settings.closed=true;
            w.SetObjects(new WindowObject[,]{
              {new TextWindowObject("Warning")},
              {close}                     
            });
            w.settings.hasButtons = false;
            GameStateManager.Get.CurrentGameState.ui.Add(w);
        }
    }
}
