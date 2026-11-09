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
    class DeckConstructMode:GameState
    {
        public static SortedCardGroupWindow deck;
        public static SortedCardGroupWindow allCards;

        public DeckConstructMode()
            : base("DeckConstructMode")
        {
            allCards = new SortedCardGroupWindow(CardBluePrint.GetAllCards()
                , new Rectangle(0, 0, 1, 1), 3, false, false, false);
            deck = new SortedCardGroupWindow(null, new Rectangle(0, 0, 1, 1), 6, false, false, false);
            allCards.setDelegates(AddToDeck, null, DropFromAllCards);
            deck.setDelegates(null, RemoveFromDeck, null);
            Resize();
        }
        public override void onActivation()
        {
            base.onActivation();

            //SoundManager.PlaySong("Music/lucmusic");
        }
        public override void Update(GameTime gameTime)
        {
            deck.Update(gameTime);
            allCards.Update(gameTime);
            base.Update(gameTime);
        }
        public override void  Draw(GameTime gameTime, SpriteBatch spriteBatch)
        {
            deck.Draw(spriteBatch);
            allCards.Draw(spriteBatch);
            base.Draw(gameTime, spriteBatch);
        }
        public override void ResolutionChanged()
        {
            Resize();
        }
        void DropFromAllCards(Card c, Point p)
        {
            if (deck.PositionBox.Contains(p))
                AddToDeck(c);
        }
        void AddToDeck(Card c)
        {
            deck.AddACard(c.Clone());
            SoundManager.PlaySound("Sound/letter", true);
        }
        void RemoveFromDeck(Card c)
        {
            deck.RemoveACard(c);
            tip = null;
            SoundManager.PlaySound("Sound/card", true);
        }
        public void Resize()
        {
            Point p = GameEnvironment.Resolution;
            Rectangle allcards = new Rectangle(0, 0, p.X / 3, p.Y);
            Rectangle deckrect = new Rectangle(allcards.Right, 0, p.X - allcards.Right, p.Y);

            allCards.Resize(allcards);
            deck.Resize(deckrect);
        }
    }
}
