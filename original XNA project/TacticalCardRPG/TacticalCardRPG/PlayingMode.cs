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
using TacticalCardRPG.AI;
using GameManagement.Animators;


namespace TacticalCardRPG
{
    class PlayingMode:GameState
    {
        public static Field cardField;
        public static CardsUI cardUI;

        public static Fight cardFight;
        public static MoveWindow movewindow;

        public static TurnManager turns;
        public static Player[] players;
        public PlayingMode()
            :base("PlayingMode")
        {
            cardField = new Field(8, 6);
            Player bot = new Player();
            Player bot2 = new Player();
            //bot.SetAI(new RandomAI(bot));
            bot2.SetAI(new RandomAI(bot2));
            players = new Player[] { bot, bot2 };
            turns = new TurnManager(players);
            ui = new UISystem();
            cardUI = new CardsUI(players[0]);
            new CardsUI(players[1]);
            MakePlayerTabs();

            cardField.BonusAnimation = BonusAnimate;
            cardField.DropAnimation = DropAnimate;
        }
        public override void onActivation()
        {
            base.onActivation();
            turns.Activate();

            //SoundManager.PlaySong("Music/lucmusic");
        }
        public override void Update(GameTime gameTime)
        {
            ui.Update(gameTime);
            if (!UIinteracted() && cardFight == null && movewindow == null)
            {
                cardUI.Update(gameTime);
                cardField.Update(gameTime);
            }
            if (cardFight != null)
                cardFight.Update(gameTime);
            if (movewindow != null)
            {
                movewindow.Update(gameTime);
                if (movewindow.settings.closed) movewindow = null;
            }
            turns.Update(gameTime);

            if (InputHelper.Get.KeyPressed(Keys.Space))
            {
                turns.NextPhase();
            }
            if (InputHelper.Get.KeyPressed(Keys.F))
            {
                FieldCard from = CardBluePrint.MakeCard("Village") as FieldCard;
                from.Owner = players[0];
                from.Addcard(CardBluePrint.MakeCard("Archer"));
                from.Addcard(CardBluePrint.MakeCard("Assassin"));
                from.Addcard(CardBluePrint.MakeCard("Knight"));
                from.Addcard(CardBluePrint.MakeCard("Castle"));

                FieldCard to = CardBluePrint.MakeCard("Fields") as FieldCard;
                to.Owner = players[1];
                to.Addcard(CardBluePrint.MakeCard("Farmer"));
                to.Addcard(CardBluePrint.MakeCard("Castle"));
                to.Addcard(CardBluePrint.MakeCard("Miner"));

                cardFight = new Fight(from, to, CardFightDone);
            }

            base.Update(gameTime);
        }
        public override void  Draw(GameTime gameTime, SpriteBatch spriteBatch)
        {
            spriteBatch.GraphicsDevice.Clear(new Color(35, 50, 63));
            cardUI.Draw(gameTime, spriteBatch);
            ui.Draw(gameTime, spriteBatch);
            if (cardFight != null)
                cardFight.Draw(spriteBatch);
            if (movewindow != null)
                movewindow.Draw(spriteBatch);
            foreach (GameObject obj in gamestateObjects)
            {
                obj.Draw(gameTime, spriteBatch);
            }
            if (tip != null) tip.Draw(gameTime, spriteBatch);
        }
        public void Move(Card from, Card to, int cost)
        {
            movewindow = new MoveWindow(Point.Zero, from as FieldCard, to as FieldCard, cost);
        }
        public void Move(Card from, Card to)
        {
            AStar a = cardField.PathFind(cardField.GridPlaceOfCard(from).Value, cardField.GridPlaceOfCard(to).Value, from.Owner);
            if(a.pathCost>=0)
                movewindow = new MoveWindow(Point.Zero, from as FieldCard, to as FieldCard, (int)a.pathCost);
        }
        public static void Fight(Card from, Card to)
        {
            if (from.Owner != ActivePlayer)
                return;
            cardFight = new Fight(from as FieldCard, to as FieldCard, CardFightDone);
        }

        static void CardFightDone()
        {
            cardFight = null;
            if (ActivePlayer.GetAI != null)
                new Waiter(.4f, () => turns.TryAI());
        }

        public override void ResolutionChanged()
        {
            cardUI.Resize();
        }
        bool UIinteracted()
        {
            return ui.Interacted;
        }
        void MakePlayerTabs()
        {
            int x = 0;
            foreach (Player p in players)
            {
                PlayerInfoTab t = PlayerInfoTab.InfoTab(p, new Point(x,0));
                x = t.Right;
                p.infoTab = t;
                ui.Add(t);
            }
        }
        public static Player ActivePlayer { get { return turns.ActivePlayer; } }
        void BonusAnimate(List<CardBonus> list)
        {
            cardUI.fieldRep.AnimateBonuses(list);
        }
        void DropAnimate(Card c)
        {
            cardUI.fieldRep.DroppedCard(c);
        }
    }
}
