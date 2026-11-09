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
using TacticalCardRPG.Cards;
using UI;

namespace TacticalCardRPG.UI
{
    class MoveWindow : Window
    {
        public Card active;

        FieldCard from, to;
        Unit[] originalfrom, originalto;
        CardGroupWindow fromUnits, toUnits;
        CardGroupWindow fromDetail, toDetail;
        TextWindowObject text;
        int movecost = 1;

        public MoveWindow(Point position, FieldCard from, FieldCard to, int movecost)
            : base(Settings.standardWindowSettings, new Rectangle(0, 0, 1, 1))
        {
            this.from = from; this.to = to;
            settings.hasButtons = false;
            copyfrom(); // for some reason an array of referenced is referenced instead of copied. Fucking C#.
            this.movecost = movecost;

            //instantiate all subobjects
            fromDetail = new CardGroupWindow(new Card[] { from }, new Rectangle(0, 0, 160, 160), 1, false, false, false, 2);
            toDetail = new CardGroupWindow(new Card[] { to }, new Rectangle(0, 0, 160, 160), 1, false, false, false, 2);
            fromUnits = new CardGroupWindow(from.Units, new Rectangle(0, 0, 480, 160), 1);
            toUnits = new CardGroupWindow(to.Units, new Rectangle(0, 0, 480, 160), 1);
            fromUnits.OnDropCard = DropOnTo;
            toUnits.OnDropCard = DropOnFrom;
            text = new TextWindowObject("");
            resetcards();

            //Set objects and correct window size.
            SetSizeFromNewObjects(new WindowObject[,] {{text},
                { new WindowObjectTable(new WindowObject[,] {{fromDetail, fromUnits},{toDetail, toUnits}}) },
                { new WindowObjectTable(new WindowObject[,]{{Settings.button("Cancel",OnCancel),Settings.button("Done",OnDone)}}) }
            }, position);

            settings.outlinecenter = true;
        }
        void OnDone()
        {
            if (cost() > from.Owner.AP)
            {
                from.Units = originalfrom;
                to.Units = originalto;
                resetcards();
            }
            else
            {
                from.Owner.AP -= cost();
                PlayingMode.cardField.OnChange();
                settings.closed = true;
            }
        }
        void OnCancel()
        {
            from.Units = originalfrom;
            to.Units = originalto;
            settings.closed = true;
        }
        void DropOnTo(Card c, Point p)
        {
            if (toUnits.PositionBox.Contains(p))
            {
                if (to.Addcard(c))
                    from.RemoveCard(c as Equipable);
                resetcards();
            }
        }
        void DropOnFrom(Card c, Point p)
        {
            if (fromUnits.PositionBox.Contains(p))
            {
                if (from.Addcard(c))
                    to.RemoveCard(c as Equipable);
                resetcards();
            }
        }
        void resetcards()
        {
            fromUnits.SetCards(from.Units);
            toUnits.SetCards(to.Units);
            text.SetString(string.Format("Moving units between {0} and {1}. Current AP cost: {2}", from.Name, to.Name, cost()));
        }
        int cost()
        {
            int moves = 0;
            foreach (Card c in from.Units)
                if (c != null && !originalfrom.Contains(c))
                    moves++;
            foreach (Card c in to.Units)
                if (c != null && originalfrom.Contains(c))
                    moves++;
            return movecost * moves;
        }
        public override void Update(GameTime gameTime)
        {
            base.Update(gameTime);
            active = null;
            if (fromDetail.Active() != null) active = fromDetail.Active();
            if (toDetail.Active() != null) active = toDetail.Active();
            if (fromUnits.Active() != null) active = fromUnits.Active();
            if (toUnits.Active() != null) active = toUnits.Active();
            if (active != null) PlayingMode.cardUI.info.setCard(active, false);
        }
        void copyfrom()
        {
            originalfrom = new Unit[from.Units.Length];
            for (int i = 0; i < from.Units.Length; i++)
                originalfrom[i] = from.Units[i];

            originalto = new Unit[to.Units.Length];
            for (int i = 0; i < to.Units.Length; i++)
                originalto[i] = to.Units[i];
        }
    }
}
