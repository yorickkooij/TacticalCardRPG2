using System;
using System.Collections.Generic;
using Microsoft.Xna.Framework;
using GameManagement.GameObjects;
using GameManagement;
using TacticalCardRPG.Cards;
using TacticalCardRPG.TurnManagement;
using CardBluePrints;

namespace TacticalCardRPG.FieldExtensions
{
    static class FieldExtensions
    {
        public static FieldCard[] PopulatedCards(this Field field, Player owner)
        {
            List<FieldCard> list = new List<FieldCard>();
            foreach (Card f in field.cardField)
            {
                if (f is FieldCard && f.Owner == owner)
                    if ((f as FieldCard).UnitCount > 0) list.Add(f as FieldCard);
            }
            return list.ToArray();
        }
        public static FieldCard[] CardsWithSpaceForUnits(this Field field, Player owner)
        {
            List<FieldCard> list = new List<FieldCard>();
            foreach (Card f in field.cardField)
            {
                if (f is FieldCard && f.Owner == owner)
                    if ((f as FieldCard).UnitCapacity - (f as FieldCard).UnitCount > 0) list.Add(f as FieldCard);
            }
            return list.ToArray();
        }
        public static FieldCard[] AttackableCards(this Field field, Player owner)
        {
            List<FieldCard> list = new List<FieldCard>();
            foreach (Card f in field.cardField)
            {
                if (f != null && f.Owner != owner)
                {
                    foreach (Card x in field.CardsNeighbours(f))
                        if (x != null && x.Owner == owner && (x as FieldCard).UnitCount > 0)
                        {
                            list.Add(f as FieldCard);
                            continue;
                        }
                }
            }
            return list.ToArray();
        }
    }
}
