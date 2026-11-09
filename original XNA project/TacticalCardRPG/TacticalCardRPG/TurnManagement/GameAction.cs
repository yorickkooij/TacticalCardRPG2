using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using TacticalCardRPG.Cards;
using Microsoft.Xna.Framework;

namespace TacticalCardRPG.TurnManagement
{

    public abstract class GameAction
    {
        protected Player player;
        public GameAction(Player actor)
        {
            player = actor;
        }
        public abstract void ReDoAction();
        public abstract void UndoAction();
    }
    public class Action_Move : GameAction
    {
        Card c;
        Point p;
        public Action_Move(Player actor, Card card, Point place)
            : base(actor)
        {
            c = card;
            p = place;
        }
        public override void ReDoAction()
        {
            if (!PlayingMode.cardField.DropCard(c, p))
            {
                throw new Exception("Failed redo action.");
            }
        }
        public override void UndoAction()
        {
            Field f = PlayingMode.cardField;
            if (c is FieldCard)
            {
                if (f.GetCard(p) == c)
                    f.cardField[p.X, p.Y] = null;
                else
                    throw new Exception("Failed to remove card: "+c.Name+" during undo action.");
                return;
            }
            if (c is Equipable)
            {
                FieldCard x = f.GetCard(p) as FieldCard;
                if (x.Contains(c))
                    x.RemoveCard(c as Equipable);
                else
                    throw new Exception("Failed to remove card: " + c.Name + " during undo action.");
                return;
            }
            throw new Exception("Unknown Exception during undo action");
        }
    }
}
