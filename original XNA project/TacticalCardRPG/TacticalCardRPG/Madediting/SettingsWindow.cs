using System;
using System.Collections.Generic;
using System.Linq;
using Microsoft.Xna.Framework;
using Microsoft.Xna.Framework.Content;
using Microsoft.Xna.Framework.Graphics;
using Microsoft.Xna.Framework.Input;
using GameManagement;
using TacticalCardRPG.Cards;
using UI;
using GameManagement.GameObjects;
using TacticalCardRPG.UI;
using TacticalCardRPG.TurnManagement;
using GameManagement.Sound;
using GameManagement.UI;
using CardBluePrints;

namespace TacticalCardRPG
{
    class MapSettingsWindow : Window
    {
        Multipicker activePlayer;
        public MapSettingsWindow(Rectangle pos)
            : base(Settings.standardWindowSettings, pos)
        {
            activePlayer = new Multipicker(new Texture2D[]{
                GameEnvironment.ResourceManager.getResource<Texture2D>("Mapeditor crap/whitesquare"),
                GameEnvironment.ResourceManager.getResource<Texture2D>("Mapeditor crap/redsquare"),
                GameEnvironment.ResourceManager.getResource<Texture2D>("Mapeditor crap/bluesquare"),
                GameEnvironment.ResourceManager.getResource<Texture2D>("Mapeditor crap/greensquare"),
                GameEnvironment.ResourceManager.getResource<Texture2D>("Mapeditor crap/yellowsquare")});
            activePlayer.activechoice = 0;
            SetObjects(new WindowObject[,] { { activePlayer } });
            settings.draggable = false;
            settings.hasButtons = false;
        }
        public int ActiveChoice { get { return activePlayer.activechoice - 1; } }
    }
}
