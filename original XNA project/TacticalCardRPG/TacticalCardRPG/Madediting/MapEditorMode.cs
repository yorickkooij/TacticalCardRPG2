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
using System.IO;


namespace TacticalCardRPG
{
    class MapEditorMode : GameState
    {
        public Field field;
        FieldRepresentation representation;
        public SortedCardGroupWindow allCards;
        MapSettingsWindow settings = new MapSettingsWindow(new Rectangle(0, 0, 1, 1));
        AskSize sizeask;

        public MapEditorMode()
            : base("DeckConstructMode")
        {
            sizeask = new AskSize(Initialize);
        }
        void Initialize(int xsize, int ysize)
        {
            sizeask = null;
            allCards = new SortedCardGroupWindow(CardBluePrint.GetAllCards()
               , new Rectangle(0, 0, 1, 1), 3, false, false, true);
            allCards.setDelegates(null, null, DropFromAllCards);
            field = new Field(xsize, ysize);
            representation = new FieldRepresentation(field, new Rectangle(0, 0, 1, 1));
            representation.highLights.showActivePlayer = false;
            Resize();
        }
        public override void onActivation()
        {
            base.onActivation();
            //SoundManager.PlaySong("Music/lucmusic");
        }
        public override void Update(GameTime gameTime)
        {
            if (sizeask != null) { sizeask.Update(gameTime); return; }
            field.Update(gameTime);
            representation.Update(gameTime);
            allCards.Update(gameTime);
            settings.Update(gameTime);
            base.Update(gameTime);
            if (InputHelper.Get.KeyPressed(Keys.V))
                System.Windows.Forms.Clipboard.SetText(new Level.Level(field).ToString());
        }
        public override void Draw(GameTime gameTime, SpriteBatch spriteBatch)
        {
            if (sizeask != null) { sizeask.Draw(spriteBatch); return; }
            representation.Draw(gameTime, spriteBatch);
            allCards.Draw(spriteBatch);
            settings.Draw(spriteBatch);
            base.Draw(gameTime, spriteBatch);
        }
        public override void ResolutionChanged()
        {
            Resize();
        }
        void DropFromAllCards(Card c, Point p)
        {
            if (!allCards.PositionBox.Contains(p))
            {
                Card x;
                representation.ForceDropCard(x = c.Clone());
                representation.DroppedCard(x);
                if(settings.ActiveChoice>=0&&settings.ActiveChoice<PlayingMode.players.Length)
                    x.Owner = PlayingMode.players[settings.ActiveChoice];
                representation.highLights.Update();
            }
        }
        public void Resize()
        {
            Point p = GameEnvironment.Resolution;
            Rectangle allcards = new Rectangle(p.X - p.X / 3, 0, p.X / 3, p.Y);
            Rectangle deckrect = new Rectangle(0, 0, p.X - p.X / 3, p.Y);
            allcards.Height = (allcards.Height / 4 * 3);
            Rectangle settingsrect = allcards;
            settingsrect.Y = settingsrect.Bottom;
            settingsrect.Height /= 3;
            if(allCards!=null) allCards.Resize(allcards);
            if (representation != null) representation.ScreenLocation = deckrect;
            settings.Resize(settingsrect);
        }
        class AskSize : Window
        {
            NumberSearchBar x, y;
            Action<int, int> whendone;
            public AskSize(Action<int,int> ondone)
                :base(Settings.standardWindowSettings,new Rectangle(GameEnvironment.Resolution.X/4,GameEnvironment.Resolution.Y/4,GameEnvironment.Resolution.X/2,GameEnvironment.Resolution.Y/2))
            {
                whendone = ondone;
                settings.hasButtons = false;
                settings.draggable = false;
                SetObjects(new WindowObject[,]{
                    {new TextWindowObject("Pick a size for the map you are about to make"),null},
                {x = new NumberSearchBar(null,200,true), y = new NumberSearchBar(null,200,true)},
                {Settings.button("Done",WhenDone),null}});
            }
            void WhenDone()
            {
                whendone(int.Parse(x.search), int.Parse(y.search));
            }
        }
    }
}
