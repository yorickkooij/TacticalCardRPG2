using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using TacticalCardRPG.Cards;
using GameManagement;
using CardDataTypes;
using TacticalCardRPG;

namespace CardBluePrints
{
    public class CardCheck
    {
        public virtual bool Verify(Card c, ref List<Card> responsible) { return true; }
        public virtual bool Verify(Card c) { return true; }
    }
    public class PlaceCheck : CardCheck
    {
        string name;
        public PlaceCheck(string cardname)
        {
            name = cardname;
        }
        public override bool Verify(Card c, ref List<Card> responsible)
        {
            if (responsible == null) responsible = new List<Card>(); 
            if (c.Name == name)
            {
                responsible.Add(c);
                return true;
            }
            else if ((c is FieldCard)) if ((c as FieldCard).Contains(name))
                {
                    responsible.Add((c as FieldCard).GetContainedCard(name));
                    return true;
                }
            return false;
        }
        public override bool Verify(Card c)
        {
            if (c.Name == name)
            {
                return true;
            }
            else if ((c is FieldCard)) if ((c as FieldCard).Contains(name))
                {
                    return true;
                }
            return false;
        }
    }
    public class IsHasNotCheck : CardCheck
    {
        string name;
        public IsHasNotCheck(string cardname)
        {
            name = cardname;
        }
        public override bool Verify(Card c, ref List<Card> responsible)
        {
            if (c.Name == name) return false;
            if ((c is FieldCard)) if ((c as FieldCard).Contains(name)) return false;
            return true;
        }
        public override bool Verify(Card c)
        {
            if (c.Name == name) return false;
            if ((c is FieldCard)) if ((c as FieldCard).Contains(name)) return false;
            return true;
        }
    }
    public class InRangeCheck : CardCheck
    {
        string target;
        int range, count;
        bool friendly;
        public InRangeCheck(string Name, int range, int count, bool friendlyOnly = true)
        {
            target = Name;
            this.range = range;
            this.count = count;
            this.friendly = friendlyOnly;
        }
        public override bool Verify(Card c, ref List<Card> responsible)
        {
            if (responsible == null) responsible = new List<Card>(); 
            int count = 0;
            foreach (Card x in PlayingMode.cardField.CardsInRange(c, range))
                if (x != null) if (x.Owner == c.Owner || !friendly)
                    {
                        if (x.Name == target) { count++; responsible.Add(x); }
                        else if ((x is FieldCard)) if ((x as FieldCard).Contains(target)) { count++; responsible.Add((x as FieldCard).GetContainedCard(target)); }
                    }
            return count >= this.count;
        }
        public override bool Verify(Card c)
        {
            int count = 0;
            foreach (Card x in PlayingMode.cardField.CardsInRange(c, range))
                if (x != null) if (x.Owner == c.Owner || !friendly)
                    {
                        if (x.Name == target) { count++;}
                        else if ((x is FieldCard)) if ((x as FieldCard).Contains(target)) { count++; }
                    }
            return count >= this.count;
        }
    }
    public class MultiCheck : CardCheck
    {
        CardCheck[] checks;
        bool all;
        public MultiCheck(CardCheck[] checks, bool all = false)
        {
            this.checks = checks;
            this.all = all;
        }
        public override bool Verify(Card c, ref List<Card> responsible)
        {
            if (responsible == null) responsible = new List<Card>(); 
            bool confirmed = all;
            foreach (CardCheck x in checks)
            {
                if (x.Verify(c, ref responsible) && !all) confirmed = true;
                if (!x.Verify(c, ref responsible) && all) confirmed = false;
            }
            return confirmed;
        }
        public override bool Verify(Card c)
        {

            foreach (CardCheck x in checks)
            {
                if (x.Verify(c) && !all) return true;
                if (!x.Verify(c) && all) return false;
            }
            return all;
        }
    }
    public class PlacedOnCheck
    {
        CardCheck t, o;
        public bool both;
        public PlacedOnCheck(CardCheck thisCard, CardCheck otherCard, bool mustBothApply)
        {
            t = thisCard;
            o = otherCard;
        }
        public bool Verify(Card thisCard, Card otherCard)
        {
            if (both) return (t.Verify(thisCard) && o.Verify(otherCard));
            else return (t.Verify(thisCard) || o.Verify(otherCard));
        }
    }
}
