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
    public class CardBonus
    {
        public CardCheck condition;
        public Card owner;
        bool applied;
        public int food = 0, wood = 0, metal = 0, ap = 0, travelcost = 0, stealth = 0, ranged = 0, melee = 0, health = 0;
        public CardBonus(CardCheck condition, Card owner, int food, int wood, int metal, int ap, int travelcost, int stealth, int ranged, int melee, int health)
        {
            this.condition = condition;
            this.food = food;
            this.wood = wood;
            this.metal = metal;
            this.ap = ap;
            this.travelcost = travelcost;
            this.stealth = stealth;
            this.ranged = ranged;
            this.melee = melee;
            this.health = health;
            this.owner = owner;
        }
        public bool WouldApply() { bool b; return WouldApply(out b); }
        public bool WouldApply(out bool istrue, ref List<Card> responsible)
        {
            istrue = false;
            if (owner is Equipable)
                istrue = condition.Verify((owner as Equipable).PlacedOn, ref responsible);
            else
                istrue = condition.Verify(owner, ref responsible);
            if (istrue && !applied)
            {
                return true;
            }
            if (!istrue && applied)
            {
                return false;
            }
            return false;
        }
        public bool WouldApply(out bool istrue)
        {
            istrue = false;
            if (owner is Equipable)
                istrue = (condition.Verify((owner as Equipable).PlacedOn));
            else
                istrue = condition.Verify(owner);
            if (istrue && !applied)
            {
                return true;
            }
            if (!istrue && applied)
            {
                return false;
            }
            return false;
        }
        public bool Apply()
        {
            bool istrue = false;
            WouldApply(out istrue);
            if (istrue && !applied)
            {
                ApplyBonus();
                return true;
            }
            if (!istrue && applied)
            {
                UndoBonus();
                return false;
            }
            return false;
        }
        private void ApplyBonus()
        {
            if (applied) return;
            applied = true;
            owner.Food += food;
            owner.Wood += wood;
            owner.Metal += metal;
            owner.AP += ap;
            owner.Travelcost += travelcost;
            if (owner is Unit)
            {
                (owner as Unit).Stealth += stealth;
                (owner as Unit).health += health;
                (owner as Unit).maxhealth += health;
                (owner as Unit).Ranged += ranged;
                (owner as Unit).Melee += melee;
            }
        }
        public void UndoBonus()
        {
            if (!applied) return;
            applied = false;
            owner.Food -= food;
            owner.Wood -= wood;
            owner.Metal -= metal;
            owner.AP -= ap;
            owner.Travelcost -= travelcost;
            if (owner is Unit)
            {
                (owner as Unit).Stealth -= stealth;
                (owner as Unit).health -= health;
                (owner as Unit).maxhealth -= health;
                (owner as Unit).Ranged -= ranged;
                (owner as Unit).Melee -= melee;
            }
        }
    }
}
